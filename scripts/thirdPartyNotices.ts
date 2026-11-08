/**
 * The third-party notices of the built site (docs/design.md §8). The bundle carries code from its dependencies (React,
 * zustand, jsPDF…), and their licences ask for their copyright notices to come with it. A Vite plugin collects the
 * packages the bundle really contains, checks their licences against an allowlist, and writes their notices to
 * third-party-notices.txt beside the app, which the About dialog links to. What the bundle carries that isn't a module
 * (the documentation pages' font, icons inside a theme's CSS) can't be traced that way: it is listed by hand as an
 * ExtraNotice, and a font file that no ExtraNotice covers fails the build.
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
  /** Its version; empty for work that has none to name (see ExtraNotice). */
  version: string;
  /** SPDX licence expression from its package.json, e.g. 'MIT' or '(MPL-2.0 OR Apache-2.0)'; '' if it gives none. */
  license: string;
  /** Its licence file's text, if it has one. */
  licenseText?: string;
}

/**
 * Third-party work in the bundle that isn't a module, so its package can't be found: a font, or icons inside a theme's
 * CSS. Its notice is written by hand, after its licence has been read; the allowlist doesn't apply.
 */
export interface ExtraNotice extends BundledPackage {
  /** The built files it is in, e.g. /^assets\/inter-.*\.woff2$/: listed only when one is there. Absent: always listed. */
  assets?: RegExp;
}

/** Built files that are fonts, which need a notice of their own (ExtraNotice). */
const FONT_FILE = /\.(woff2?|ttf|otf|eot)$/i;

/** The extra notices for a bundle with these built file names: those always listed, and those whose files are there. */
export function extrasPresent(fileNames: readonly string[], extras: readonly ExtraNotice[]): ExtraNotice[] {
  return extras.filter((e) => !e.assets || fileNames.some((f) => e.assets!.test(f)));
}

/** The built font files no extra notice covers. */
export function uncoveredFonts(fileNames: readonly string[], extras: readonly ExtraNotice[]): string[] {
  return fileNames.filter((f) => FONT_FILE.test(f) && !extras.some((e) => e.assets?.test(f)));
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

/** A licence text's copyright lines ("Copyright (c) 2019 Paul Henschel", "(c) …", "© …"), trimmed. */
export function copyrightLines(text: string): string[] {
  return text.split('\n').map((l) => l.trim()).filter((l) => COPYRIGHT_LINE.test(l));
}

const COPYRIGHT_LINE = /^(copyright\b|\(c\)|©)/i;

/**
 * A licence text with its copyright lines and its title line ("MIT License", "The MIT License (MIT)") left out, in
 * lower case with quotes made straight and white space collapsed: two packages whose texts give the same key carry the
 * same terms, worded the same, and differ only in whose copyright they name.
 */
export function licenceKey(text: string): string {
  const lines = text.split('\n').filter((l) => !COPYRIGHT_LINE.test(l.trim()));
  const first = lines.findIndex((l) => l.trim());
  if (first >= 0 && /^[\s(]*(the\s+)?[\w.\- ]{0,30}licen[cs]e[\w.\- ()]{0,20}$/i.test(lines[first])) lines.splice(first, 1);
  return lines.join(' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * The notices file: a short header, then the packages, grouped where they can be. Packages with the same licence and
 * the same licence text apart from the copyright lines (licenceKey) share one entry: each is named with its own
 * copyright lines, which the licences ask to be kept, then the text follows once, without the copyright lines. A
 * package whose text differs in any other way gets its own entry with its whole text. Entries and the packages in them
 * are sorted by name.
 */
export function noticesText(packages: readonly BundledPackage[]): string {
  const sorted = [...packages].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
  const groups = new Map<string, BundledPackage[]>();
  for (const p of sorted) {
    // Packages without a licence file aren't grouped: there is no text to share.
    const key = p.licenseText ? `${p.license}\n${licenceKey(p.licenseText)}` : `${p.name}\n${p.version}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const rule = '-'.repeat(80);
  const title = (p: BundledPackage) => (p.version ? `${p.name} ${p.version}` : p.name);
  const header = [
    'Hex Track Designer: third-party notices',
    '',
    'The site includes code, and on its documentation pages a font and icons, from the open-source projects below. Each',
    'is listed with its version where it has one, its licence and its licence text as the project ships it. Projects',
    'whose licence texts differ only in their copyright lines are listed together: each with its own copyright lines,',
    "then the text once. The site's own code is under the MIT licence (LICENSE in the repository).",
  ];
  const entries = [...groups.values()].map((group) => {
    const [first] = group;
    const licence = `Licence: ${first.license || 'not stated'}`;
    if (group.length === 1) {
      const text = first.licenseText?.trim() ?? '(The package ships no licence file; its licence is the one named above.)';
      return [rule, title(first), licence, '', text].join('\n');
    }
    const names = group.flatMap((p) => {
      const lines = copyrightLines(p.licenseText!);
      return [`  ${title(p)}`, ...(lines.length ? lines : ['(no copyright line in its licence file)']).map((l) => `      ${l}`)];
    });
    const text = first.licenseText!.split('\n').filter((l) => !COPYRIGHT_LINE.test(l.trim())).join('\n');
    return [rule, licence, '', ...names, '', text.replace(/\n{3,}/g, '\n\n').trim()].join('\n');
  });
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
 * The Vite plugin: at build time, writes NOTICES_FILE for every package in the bundle and for the `extras` it carries,
 * and fails the build if a package has a licence ALLOWED_LICENCES doesn't cover or a font file has no extra notice.
 */
export function thirdPartyNotices(extras: readonly ExtraNotice[] = []): Plugin {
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
      const fileNames = Object.values(bundle).map((output) => output.fileName);
      const fonts = uncoveredFonts(fileNames, extras);
      if (fonts.length) {
        this.error(`Font files without a notice (an ExtraNotice, scripts/thirdPartyNotices.ts): ${fonts.join(', ')}`);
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
      this.emitFile({ type: 'asset', fileName: NOTICES_FILE, source: noticesText([...packages, ...extrasPresent(fileNames, extras)]) });
    },
  };
}
