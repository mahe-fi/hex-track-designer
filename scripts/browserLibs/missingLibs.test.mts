import { describe, expect, it } from 'vitest';
import { parseLocalEnv } from '../../e2e/localEnv.ts';
import { envFileText, isElf, parseLddMissing } from './missingLibs.mts';

// ldd's output for WebKit's library on Fedora 45, shortened.
const LDD_OUTPUT = `\tlinux-vdso.so.1 (0x00007ffd2b9f8000)
\tlibicui18n.so.74 => not found
\tlibglib-2.0.so.0 => /lib64/libglib-2.0.so.0 (0x00007f0e2c000000)
\tlibicuuc.so.74 => not found
\tlibicui18n.so.74 => not found
\tlibjpeg.so.8 => not found
\t/lib64/ld-linux-x86-64.so.2 (0x00007f0e30000000)
`;

describe('parseLddMissing', () => {
  it('lists the libraries not found, each once, in the order reported', () => {
    expect(parseLddMissing(LDD_OUTPUT)).toEqual(['libicui18n.so.74', 'libicuuc.so.74', 'libjpeg.so.8']);
  });

  it('lists nothing when every library is found, or for a file that is not linked dynamically', () => {
    expect(parseLddMissing('\tlibc.so.6 => /lib64/libc.so.6 (0x00007f0e2b000000)\n')).toEqual([]);
    expect(parseLddMissing('\tnot a dynamic executable\n')).toEqual([]);
  });
});

describe('isElf', () => {
  it('recognises the ELF signature, 0x7f then "ELF"', () => {
    expect(isElf(new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 2]))).toBe(true);
    expect(isElf(new TextEncoder().encode('#!/bin/sh'))).toBe(false);
    expect(isElf(new Uint8Array([0x7f, 0x45]))).toBe(false);
  });
});

describe('envFileText', () => {
  it('turns off the check for the windowed WebKit, in a file the browser tests accept', () => {
    expect(parseLocalEnv(envFileText(undefined))).toEqual({ PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS: '1' });
  });

  it('adds the library folder for Firefox and Chromium when they need it', () => {
    const dir = '/home/someone/.cache/hex-track-designer/browser-libs/noble/lib';
    expect(parseLocalEnv(envFileText(dir))).toEqual({
      PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS: '1',
      LD_LIBRARY_PATH: dir,
    });
  });
});
