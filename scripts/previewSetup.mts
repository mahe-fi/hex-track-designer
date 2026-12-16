/**
 * Sets up the private preview of the site on Cloudflare (docs/site.md, "Private preview"), run by
 * .github/workflows/preview.yml before every deploy. Each run looks at what exists and creates or corrects the rest:
 * the Pages project, the One-time PIN login, the policy listing who may see the preview, and the Access application
 * that puts the policy in front of the project's addresses. `check` then confirms that the addresses really ask for a
 * login, so nothing is deployed, or left deployed, in the open.
 *
 * Runs with Node's own TypeScript support, without installing the project's packages:
 *   node scripts/previewSetup.mts setup
 *   node scripts/previewSetup.mts check https://hex-trak-designer-preview.pages.dev/ …
 * Environment: CLOUDFLARE_API_TOKEN, PREVIEW_EMAILS, PROJECT, and optionally CLOUDFLARE_ACCOUNT_ID (found from the
 * token otherwise). `setup` writes the account ID to $GITHUB_OUTPUT as account-id when it is set.
 */
import { appendFileSync } from 'node:fs';

const API = 'https://api.cloudflare.com/client/v4';

/** Name of the Access policy listing the people let in; it is found again by this name. */
export const POLICY_NAME = 'Hex Trak Designer preview: invited people';

/** How long a login lasts before the one-time code is asked for again. */
const SESSION = '168h';

/**
 * The email addresses in PREVIEW_EMAILS, separated by commas, spaces or new lines: trimmed, lower-cased, each once.
 * Throws if there are none or one isn't an address, so the preview is never opened to an empty or broken list; the
 * error gives the positions of bad entries, never the entries themselves.
 */
export function parseEmails(text: string): string[] {
  const emails = [...new Set(text.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => e !== ''))];
  if (emails.length === 0) throw new Error('PREVIEW_EMAILS lists no email addresses.');
  // Names bad entries by position only: the list is a secret, and the log masks it only when written out whole.
  const bad = emails.flatMap((e, i) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? [] : [i + 1]));
  if (bad.length > 0) {
    throw new Error(`PREVIEW_EMAILS has entries that are not email addresses, at positions ${bad.join(', ')} (counting from 1, repeats left out).`);
  }
  return emails;
}

/** The addresses a Pages project serves: its main one, and the per-deploy and branch ones under it. */
export function projectHosts(project: string): string[] {
  return [`${project}.pages.dev`, `*.${project}.pages.dev`];
}

/** An Access application, as far as finding the project's one needs it. */
export interface AccessApp {
  id: string;
  name?: string;
  domain?: string;
  self_hosted_domains?: string[];
  destinations?: { type?: string; uri?: string }[];
}

/** Every address an Access application covers, from whichever of its fields name them. */
export function appHosts(app: AccessApp): string[] {
  const hosts = [app.domain, ...(app.self_hosted_domains ?? []), ...(app.destinations ?? []).map((d) => d.uri)];
  return [...new Set(hosts.filter((h): h is string => !!h).map((h) => h.replace(/\/.*$/, '').toLowerCase()))];
}

/**
 * The Access applications covering any of the project's addresses: the one made by an earlier run, or by the Pages
 * dashboard's "Enable access policy" button. Matches whole addresses only, so `x-hex-trak-designer-preview` isn't ours.
 */
export function projectApps(apps: AccessApp[], project: string): AccessApp[] {
  const ours = projectHosts(project);
  return apps.filter((app) => appHosts(app).some((h) => ours.includes(h)));
}

/** The policy's settings: let in the listed addresses, nobody else. */
export function policySettings(emails: string[]): object {
  return {
    name: POLICY_NAME,
    decision: 'allow',
    include: emails.map((email) => ({ email: { email } })),
    session_duration: SESSION,
  };
}

/**
 * The Access application's settings: both of the project's addresses, behind the policy, with the One-time PIN as
 * the only login, so visitors go straight to the form asking for their address.
 */
export function appSettings(project: string, policyId: string, loginId: string): object {
  const hosts = projectHosts(project);
  return {
    name: `${project} (preview)`,
    type: 'self_hosted',
    domain: hosts[0],
    destinations: hosts.map((uri) => ({ type: 'public', uri })),
    policies: [{ id: policyId, precedence: 1 }],
    allowed_idps: [loginId],
    auto_redirect_to_identity: true,
    app_launcher_visible: false,
    session_duration: SESSION,
  };
}

/**
 * Whether a response to an anonymous request shows Access in front of the page: a redirect to the team's login at
 * <team>.cloudflareaccess.com. Anything else (the page itself, a 404 from Pages) means the address is open.
 */
export function asksForLogin(status: number, location: string | null): boolean {
  if (status < 300 || status >= 400 || !location) return false;
  try {
    return new URL(location).hostname.endsWith('.cloudflareaccess.com');
  } catch {
    return false;
  }
}

/** A Cloudflare API answer: its HTTP status and, when it worked, its result. */
interface Answer<T> {
  status: number;
  result: T;
}

/** What the API calls go with: the token, and the account once it is known. */
interface Connection {
  token: string;
  account?: string;
}

/**
 * Calls the Cloudflare API, under /accounts/<account> when the connection has one; throws with Cloudflare's own
 * messages on failure, except for the statuses in `allow`. The error names the path without the account, so the
 * account ID, a secret when set, stays out of the log.
 */
async function cf<T>(api: Connection, method: string, path: string, body?: object, allow: number[] = []): Promise<Answer<T>> {
  const prefix = api.account ? `/accounts/${api.account}` : '';
  const response = await fetch(API + prefix + path, {
    method,
    headers: { Authorization: `Bearer ${api.token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (allow.includes(response.status)) return { status: response.status, result: undefined as T };
  const json = (await response.json().catch(() => ({}))) as { success?: boolean; result?: T; errors?: { message: string }[] };
  if (!response.ok || !json.success) {
    const messages = (json.errors ?? []).map((e) => e.message).join('; ') || response.statusText;
    throw new Error(`Cloudflare: ${method} ${path} answered ${response.status}: ${messages}`);
  }
  return { status: response.status, result: json.result as T };
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set (a repository secret; see docs/site.md, "Private preview").`);
  return value;
}

/** The account the token belongs to: CLOUDFLARE_ACCOUNT_ID if set, otherwise the token's one account. */
async function findAccount(token: string): Promise<string> {
  const given = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  if (given) return given;
  const { result: accounts } = await cf<{ id: string; name: string }[]>({ token }, 'GET', '/accounts');
  if (accounts.length !== 1) {
    throw new Error(`The token reaches ${accounts.length} accounts; set CLOUDFLARE_ACCOUNT_ID to choose one.`);
  }
  return accounts[0].id;
}

async function setup(): Promise<void> {
  const token = required('CLOUDFLARE_API_TOKEN');
  const project = required('PROJECT');
  const emails = parseEmails(required('PREVIEW_EMAILS'));
  const account = await findAccount(token);
  const api: Connection = { token, account };

  // Zero Trust is joined in the dashboard (a team name and the Free plan); the API can't do that part.
  const org = await cf<{ auth_domain?: string }>(api, 'GET', `/access/organizations`, undefined, [404]);
  if (org.status === 404 || !org.result?.auth_domain) {
    throw new Error('Cloudflare Zero Trust is not set up on this account: join it once in the dashboard (Free plan).');
  }

  const found = await cf(api, 'GET', `/pages/projects/${project}`, undefined, [404]);
  if (found.status === 404) {
    await cf(api, 'POST', `/pages/projects`, { name: project, production_branch: 'main' });
    console.log(`Created the Pages project ${project}.`);
  }

  const { result: logins } = await cf<{ id: string; type: string }[]>(api, 'GET', `/access/identity_providers`);
  let login = logins.find((l) => l.type === 'onetimepin');
  if (!login) {
    ({ result: login } = await cf<{ id: string; type: string }>(api, 'POST', `/access/identity_providers`, {
      name: 'One-time PIN',
      type: 'onetimepin',
      config: {},
    }));
    console.log('Turned on the One-time PIN login.');
  }

  const { result: policies } = await cf<{ id: string; name: string }[]>(api, 'GET', `/access/policies?per_page=100`);
  let policy = policies.find((p) => p.name === POLICY_NAME);
  if (policy) {
    await cf(api, 'PUT', `/access/policies/${policy.id}`, policySettings(emails));
  } else {
    ({ result: policy } = await cf<{ id: string; name: string }>(api, 'POST', `/access/policies`, policySettings(emails)));
    console.log('Created the policy for the invited people.');
  }
  console.log(`The policy lets in ${emails.length} address${emails.length === 1 ? '' : 'es'}.`);

  const { result: apps } = await cf<AccessApp[]>(api, 'GET', `/access/apps?per_page=100`);
  const [app, ...others] = projectApps(apps, project);
  const settings = appSettings(project, policy.id, login.id);
  if (app) {
    await cf(api, 'PUT', `/access/apps/${app.id}`, settings);
  } else {
    await cf(api, 'POST', `/access/apps`, settings);
    console.log(`Created the Access application for ${projectHosts(project).join(' and ')}.`);
  }
  // Left alone: they only add their own policies on top, and deleting things isn't this script's job.
  for (const other of others) {
    console.log(`::warning::Another Access application also covers the project: ${other.name ?? other.id}.`);
  }

  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `account-id=${account}\n`);
}

/** Fails unless every address asks an anonymous visitor to log in. Retries for a while: Access takes time to apply. */
async function check(urls: string[]): Promise<void> {
  if (urls.length === 0) throw new Error('check needs the addresses to try.');
  for (const url of urls) {
    let last = '';
    for (let attempt = 1; ; attempt++) {
      const response = await fetch(url, { redirect: 'manual' }).catch((e: Error) => e);
      if (!(response instanceof Error) && asksForLogin(response.status, response.headers.get('location'))) {
        console.log(`${url} asks for a login.`);
        break;
      }
      last = response instanceof Error ? response.message : `${response.status} ${response.headers.get('location') ?? ''}`;
      if (attempt === 12) throw new Error(`${url} doesn't ask for a login (last answer: ${last}).`);
      console.log(`${url} answered ${last}; trying again in 10 s.`);
      await new Promise((resolve) => setTimeout(resolve, 10_000));
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [command, ...args] = process.argv.slice(2);
  const run = command === 'setup' ? setup() : command === 'check' ? check(args) : Promise.reject(new Error('Use setup or check.'));
  run.catch((e: Error) => {
    console.error(`::error::${e.message}`);
    process.exit(1);
  });
}
