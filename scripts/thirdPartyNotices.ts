/**
 * The third-party notices of the built site (docs/design.md §8). The bundle carries code from its dependencies (React,
 * zustand, jsPDF…), and their licences ask for their copyright notices to come with it. A Vite plugin collects the
 * packages the bundle really contains, checks their licences against an allowlist, and writes their notices to
 * third-party-notices.txt beside the app, which the About dialog links to.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/** The served file name of the notices, at the site root. */
export const NOTICES_FILE = 'third-party-notices.txt';

/**
 * Licences a bundled package may have: permissive ones that only ask for their notice to be kept. A package whose
 * licence is not here fails the build, so a new dependency's licence is looked at before it ships.
 */
export const ALLOWED_LICENCES: readonly string[] = ['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', '0BSD', 'Zlib'];

/** A package in the bundle, as its notice needs it. */
export interface BundledPackage {
  name: string;
  version: string;
  /** SPDX licence expression from its package.json, e.g. 'MIT' or '(MPL-2.0 OR Apache-2.0)'; '' if it gives none. */
  license: string;
  /** Its licence file's text, if it has one. */
  licenseText?: string;
}

/**
 * The directory of the npm package a bundled module comes from, or null for the app's own modules. Takes the last
 * node_modules in the path, so pnpm's nested store paths work: …/node_modules/.pnpm/x@1/node_modules/@scope/name/lib/a.js
 * gives …/node_modules/@scope/name. Vite's ids may carry a query (?commonjs-module) or a \0 prefix; both are ignored.
 */
export function packageDir(moduleId: string): string | null {
  const path = moduleId.replace(/^\0/, '').replace(/\?.*$/, '').replaceAll('\\', '/');
  const at = path.lastIndexOf('/node_modules/');
  if (at < 0) return null;
  const rest = path.slice(at + '/node_modules/'.length).split('/');
  const nameParts = rest[0].startsWith('@') ? 2 : 1;
  if (rest.length <= nameParts || rest[0] === '.pnpm') return null;
  return path.slice(0, at + '/node_modules/'.length) + rest.slice(0, nameParts).join('/');
}

/**
 * Whether an SPDX licence expression is allowed: a single licence must be on the list, `A OR B` needs either, `A AND B`
 * needs both. Parentheses group; AND binds tighter than OR, as in SPDX. npm's `SEE LICENSE IN <file>` counts as one
 * licence that isn't on the list (rgbcolor: `MIT OR SEE LICENSE IN FEEL-FREE.md`, allowed through MIT). An empty or
 * malformed expression is not allowed.
 */
export function licenceAllowed(expression: string, allowed: readonly string[] = ALLOWED_LICENCES): boolean {
  const tokens = expression.match(/SEE LICEN[CS]E IN [^\s()]+|\(|\)|[^\s()]+/g) ?? [];
  let i = 0;
  // Each parser returns undefined when the expression is malformed.
  const anyOf = (): boolean | undefined => {
    let result = allOf();
    while (result !== undefined && tokens[i] === 'OR') {
      i++;
      const next = allOf();
      result = next === undefined ? undefined : result || next;
    }
    return result;
  };
  const allOf = (): boolean | undefined => {
    let result = one();
    while (result !== undefined && tokens[i] === 'AND') {
      i++;
      const next = one();
      result = next === undefined ? undefined : result && next;
    }
    return result;
  };
  const one = (): boolean | undefined => {
    const token = tokens[i++];
    if (token === '(') {
      const inner = anyOf();
      return tokens[i++] === ')' ? inner : undefined;
    }
    if (token === undefined || token === ')' || token === 'AND' || token === 'OR') return undefined;
    return allowed.includes(token);
  };
  const result = anyOf();
  return result === true && i === tokens.length;
}

/** The notices file: a short header, then each package (sorted by name) with its licence and licence text. */
export function noticesText(packages: readonly BundledPackage[]): string {
  const sorted = [...packages].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
  const rule = '-'.repeat(80);
  const header = [
    'Hex Track Designer: third-party notices',
    '',
    'The app includes code from the open-source packages below. Each is listed with its version, its licence and its',
    "licence text as the package ships it. The app's own code is under the MIT licence (LICENSE in the repository).",
  ];
  const entries = sorted.map((p) =>
    [
      rule,
      `${p.name} ${p.version}`,
      `Licence: ${p.license || 'not stated'}`,
      '',
      p.licenseText?.trim() ?? '(The package ships no licence file; its licence is the one named above.)',
    ].join('\n'),
  );
  return `${[header.join('\n'), ...entries].join('\n\n')}\n`;
}

/** A package's licence expression: package.json's `license`, or the older `licenses` list joined with OR. */
function licenseOf(pkg: { license?: unknown; licenses?: unknown }): string {
  if (typeof pkg.license === 'string') return pkg.license;
  if (Array.isArray(pkg.licenses)) return pkg.licenses.map((l: { type?: string }) => l.type ?? '').filter(Boolean).join(' OR ');
  return '';
}

/** The package in `dir`, read from its package.json and licence file (LICENSE, LICENCE, COPYING, any case and extension). */
function readPackage(dir: string): BundledPackage {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.|-|$)/i.test(f));
  return {
    name: pkg.name,
    version: pkg.version,
    license: licenseOf(pkg),
    ...(file && { licenseText: readFileSync(join(dir, file), 'utf8') }),
  };
}

/**
 * The Vite plugin: at build time, writes NOTICES_FILE for every package in the bundle, and fails the build if one has
 * a licence ALLOWED_LICENCES doesn't cover.
 */
export function thirdPartyNotices(): Plugin {
  return {
    name: 'third-party-notices',
    apply: 'build',
    generateBundle(_options, bundle) {
      const dirs = new Set<string>();
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue;
        for (const id of Object.keys(output.modules)) {
          const dir = packageDir(id);
          if (dir && existsSync(join(dir, 'package.json'))) dirs.add(dir);
        }
      }
      const packages = [...dirs].map(readPackage);
      const refused = packages.filter((p) => !licenceAllowed(p.license));
      if (refused.length) {
        this.error(
          `Bundled packages with a licence outside the allowlist (scripts/thirdPartyNotices.ts): ${refused
            .map((p) => `${p.name} ${p.version} (${p.license || 'none stated'})`)
            .join(', ')}`,
        );
      }
      this.emitFile({ type: 'asset', fileName: NOTICES_FILE, source: noticesText(packages) });
    },
  };
}
