import { describe, expect, it } from 'vitest';
import { extrasPresent, licenceAllowed, noticesText, packageDir, uncoveredFonts, type ExtraNotice } from './thirdPartyNotices';

describe('finding the package a bundled module comes from', () => {
  it("takes the last node_modules in pnpm's store path", () => {
    expect(packageDir('/w/node_modules/.pnpm/react@19.1.0/node_modules/react/cjs/react.production.js')).toBe(
      '/w/node_modules/.pnpm/react@19.1.0/node_modules/react',
    );
  });

  it('keeps both parts of a scoped name', () => {
    expect(packageDir('/w/node_modules/.pnpm/@babel+runtime@7.29.10/node_modules/@babel/runtime/helpers/esm/x.js')).toBe(
      '/w/node_modules/.pnpm/@babel+runtime@7.29.10/node_modules/@babel/runtime',
    );
  });

  it("ignores Vite's \\0 prefix and query, and Windows separators", () => {
    expect(packageDir('\0C:\\w\\node_modules\\pako\\dist\\pako.esm.mjs?commonjs-proxy')).toBe('C:/w/node_modules/pako');
  });

  it("returns null for the app's own modules and for paths that end at node_modules", () => {
    expect(packageDir('/w/src/main.tsx')).toBeNull();
    expect(packageDir('\0vite/preload-helper.js')).toBeNull();
    expect(packageDir('/w/node_modules/react')).toBeNull();
    expect(packageDir('/w/node_modules/@scope/name')).toBeNull();
  });
});

describe('checking a licence expression against the allowlist', () => {
  it('allows a single listed licence and refuses an unlisted one', () => {
    expect(licenceAllowed('MIT')).toBe(true);
    expect(licenceAllowed('GPL-3.0-only')).toBe(false);
    expect(licenceAllowed('MPL-2.0')).toBe(false);
  });

  it('allows a choice when either licence is listed (dompurify: MPL-2.0 or Apache-2.0)', () => {
    expect(licenceAllowed('(MPL-2.0 OR Apache-2.0)')).toBe(true);
    expect(licenceAllowed('MPL-2.0 OR GPL-3.0-only')).toBe(false);
  });

  it('needs every licence of a combination listed (pako: MIT and Zlib)', () => {
    expect(licenceAllowed('(MIT AND Zlib)')).toBe(true);
    expect(licenceAllowed('MIT AND GPL-3.0-only')).toBe(false);
  });

  it("reads npm's SEE LICENSE IN <file> as one licence not on the list (rgbcolor)", () => {
    expect(licenceAllowed('MIT OR SEE LICENSE IN FEEL-FREE.md')).toBe(true);
    expect(licenceAllowed('SEE LICENSE IN LICENSE.txt')).toBe(false);
  });

  it('binds AND tighter than OR, and follows parentheses', () => {
    // GPL OR (MIT AND Zlib): the second choice is allowed.
    expect(licenceAllowed('GPL-3.0-only OR MIT AND Zlib')).toBe(true);
    // (GPL OR MIT) AND MPL: MPL is not.
    expect(licenceAllowed('(GPL-3.0-only OR MIT) AND MPL-2.0')).toBe(false);
  });

  it('refuses a missing or malformed expression', () => {
    for (const bad of ['', 'UNLICENSED OR', '(MIT', 'MIT)', 'AND MIT', 'MIT ISC']) expect(licenceAllowed(bad), bad).toBe(false);
  });
});

describe('the notices file', () => {
  it('lists packages by name with their version, licence and licence text', () => {
    const text = noticesText([
      { name: 'zustand', version: '5.0.16', license: 'MIT', licenseText: 'MIT License\n\nCopyright (c) 2019 Paul Henschel\n' },
      { name: 'react', version: '19.1.0', license: 'MIT', licenseText: 'MIT License\n\nCopyright (c) Meta Platforms, Inc. and affiliates.' },
    ]);
    expect(text).toMatch(/^Hex Track Designer: third-party notices\n/);
    expect(text.indexOf('react 19.1.0')).toBeLessThan(text.indexOf('zustand 5.0.16'));
    expect(text).toContain('zustand 5.0.16\nLicence: MIT\n\nMIT License\n\nCopyright (c) 2019 Paul Henschel\n');
  });

  it('says so when a package ships no licence file or names no licence', () => {
    const text = noticesText([{ name: 'raf', version: '3.4.1', license: '' }]);
    expect(text).toContain('raf 3.4.1\nLicence: not stated\n\n(The package ships no licence file; its licence is the one named above.)');
  });
});

describe('notices for what the bundle carries that is not a module', () => {
  const font: ExtraNotice = { name: 'Inter font', version: '', license: 'OFL-1.1', licenseText: 'SIL OPEN FONT LICENSE', assets: /(^|\/)inter-[^/]*\.woff2$/ };
  const icons: ExtraNotice = { name: 'Lucide icons', version: '', license: 'ISC', licenseText: 'ISC License' };

  it('lists a font only when its files are in the bundle, and icons without files always', () => {
    expect(extrasPresent(['assets/inter-roman-latin.BGqf.woff2', 'assets/app.js'], [font, icons])).toEqual([font, icons]);
    expect(extrasPresent(['assets/app.js'], [font, icons])).toEqual([icons]);
  });

  it('finds the font files no notice covers, whatever their format', () => {
    const files = ['assets/inter-roman-latin.BGqf.woff2', 'assets/other.woff', 'fonts/x.TTF', 'a.otf', 'b.eot', 'assets/app.js', 'logo.svg'];
    expect(uncoveredFonts(files, [font, icons])).toEqual(['assets/other.woff', 'fonts/x.TTF', 'a.otf', 'b.eot']);
    expect(uncoveredFonts(files, [])).toEqual(files.slice(0, 5));
  });

  it("doesn't take a file named like the font in another format, or with the name inside a word, as covered", () => {
    expect(uncoveredFonts(['assets/inter-roman.ttf', 'assets/winter-x.woff2'], [font])).toEqual(['assets/inter-roman.ttf', 'assets/winter-x.woff2']);
  });

  it('writes a notice without a version as its name alone', () => {
    expect(noticesText([font])).toContain('\nInter font\nLicence: OFL-1.1\n\nSIL OPEN FONT LICENSE');
  });
});
