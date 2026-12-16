// Which shared libraries a browser can't find, from ldd's output, and the local settings file that points it at them.

/** The libraries ldd reports as "not found", each once, in the order first reported. */
export function parseLddMissing(output: string): string[] {
  const missing = new Set<string>();
  for (const line of output.split('\n')) {
    const match = line.match(/^\s*(\S+)\s*=>\s*not found\s*$/);
    if (match) missing.add(match[1]);
  }
  return [...missing];
}

/** True if the bytes start like an ELF file (a Linux program or shared library). */
export function isElf(head: Uint8Array): boolean {
  return head.length >= 4 && head[0] === 0x7f && head[1] === 0x45 && head[2] === 0x4c && head[3] === 0x46;
}

/**
 * The text of the browser tests' .env file (e2e/localEnv.ts). It always turns off Playwright's check for the libraries
 * of the windowed WebKit, which the headless tests don't use and which the check would report missing. It adds
 * LD_LIBRARY_PATH when Firefox or Chromium need libraries from libraryDir (an absolute folder); WebKit's start script
 * replaces that variable, so WebKit gets its libraries through links in its own folder instead.
 */
export function envFileText(libraryDir: string | undefined): string {
  const lines = [
    '# Written by `pnpm setup:browser-libs`, which runs after `pnpm install` (README.md, "The browsers\' system libraries").',
    'PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1',
  ];
  if (libraryDir !== undefined) lines.push(`LD_LIBRARY_PATH=${libraryDir}`);
  return `${lines.join('\n')}\n`;
}
