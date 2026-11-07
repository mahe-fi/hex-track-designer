import { describe, expect, it } from 'vitest';
import { licenceAllowed, noticesText, packageDir } from './thirdPartyNotices';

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
