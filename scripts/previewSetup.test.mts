import { describe, expect, it } from 'vitest';
import { appHosts, appSettings, asksForLogin, parseEmails, POLICY_NAME, policySettings, projectApps } from './previewSetup.mts';

describe('reading the preview email list', () => {
  it('splits on commas, spaces and new lines, lower-cases and drops repeats', () => {
    expect(parseEmails(' Ann@Example.com, bob@example.org\n\nann@example.com;carl@example.net ')).toEqual([
      'ann@example.com',
      'bob@example.org',
      'carl@example.net',
    ]);
  });

  it("refuses an empty list, so a missing secret can't leave the policy empty", () => {
    expect(() => parseEmails('')).toThrow(/no email addresses/);
    expect(() => parseEmails(' ,\n ')).toThrow(/no email addresses/);
  });

  it('refuses entries that are not addresses, giving their positions', () => {
    expect(() => parseEmails('ann@example.com, bob, carl@localhost')).toThrow(/positions 2, 3 /);
  });

  it('keeps the bad entries out of the error, since the list is a secret', () => {
    expect(() => parseEmails('ann@example.com, bob, carl@localhost')).toThrow(
      expect.objectContaining({ message: expect.not.stringMatching(/bob|carl|ann/) }),
    );
  });
});

describe('finding the Access application of the preview project', () => {
  const project = 'hex-trak-designer-preview';

  it('reads the addresses from domain, self_hosted_domains and destinations, without paths', () => {
    expect(
      appHosts({
        id: 'a',
        domain: 'Hex-Trak-Designer-Preview.pages.dev/hex-trak-designer',
        self_hosted_domains: ['hex-trak-designer-preview.pages.dev'],
        destinations: [{ type: 'public', uri: '*.hex-trak-designer-preview.pages.dev' }, { type: 'private' }],
      }),
    ).toEqual(['hex-trak-designer-preview.pages.dev', '*.hex-trak-designer-preview.pages.dev']);
  });

  it("finds the one the dashboard's button makes, which covers only the per-deploy addresses", () => {
    const button = { id: 'b', domain: '*.hex-trak-designer-preview.pages.dev' };
    expect(projectApps([{ id: 'x', domain: 'example.com' }, button], project)).toEqual([button]);
  });

  it('matches whole addresses only, not projects whose names end the same way', () => {
    const apps = [
      { id: 'x', domain: 'x-hex-trak-designer-preview.pages.dev' },
      { id: 'y', domain: '*.hex-trak-designer-preview.pages.dev.example.com' },
    ];
    expect(projectApps(apps, project)).toEqual([]);
  });

  it('finds none in an account without applications', () => {
    expect(projectApps([], project)).toEqual([]);
  });
});

describe('the Access settings written to Cloudflare', () => {
  it('lets in each listed address and nobody else', () => {
    expect(policySettings(['ann@example.com', 'bob@example.org'])).toMatchObject({
      name: POLICY_NAME,
      decision: 'allow',
      include: [{ email: { email: 'ann@example.com' } }, { email: { email: 'bob@example.org' } }],
    });
  });

  it('covers both the main and the per-deploy addresses, behind the policy, with only the one-time code login', () => {
    expect(appSettings('demo', 'policy-1', 'login-1')).toMatchObject({
      type: 'self_hosted',
      domain: 'demo.pages.dev',
      destinations: [
        { type: 'public', uri: 'demo.pages.dev' },
        { type: 'public', uri: '*.demo.pages.dev' },
      ],
      policies: [{ id: 'policy-1', precedence: 1 }],
      allowed_idps: ['login-1'],
      auto_redirect_to_identity: true,
    });
  });
});

describe('telling whether an address asks for a login', () => {
  it("accepts a redirect to the team's Access login", () => {
    expect(asksForLogin(302, 'https://myteam.cloudflareaccess.com/cdn-cgi/access/login/demo.pages.dev?x=1')).toBe(true);
  });

  it('rejects the page itself, a missing page and errors', () => {
    expect(asksForLogin(200, null)).toBe(false);
    expect(asksForLogin(404, null)).toBe(false);
    expect(asksForLogin(500, null)).toBe(false);
  });

  it("rejects redirects that don't go to Access: the site's own, look-alike hosts and broken locations", () => {
    expect(asksForLogin(302, '/hex-trak-designer/')).toBe(false);
    expect(asksForLogin(302, 'https://cloudflareaccess.com.example.com/login')).toBe(false);
    expect(asksForLogin(302, 'https://evilcloudflareaccess.com/login')).toBe(false);
    expect(asksForLogin(302, null)).toBe(false);
  });
});
