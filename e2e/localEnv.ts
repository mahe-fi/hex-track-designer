// The browser tests' local settings file: .env in the checkout, written by scripts/setupBrowserLibs.mts (README.md, "The
// browsers' system libraries"). It may set only the variables below; anything else is a mistake, so it stops the tests
// rather than being passed on to the browsers.

/** Where the browsers' system libraries were unpacked: absolute folders, separated by colons. */
const LIBRARY_PATH = 'LD_LIBRARY_PATH';
/** Turns off Playwright's check for the windowed WebKit's libraries, which the headless tests don't use. */
const SKIP_CHECK = 'PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS';

/**
 * The variables a .env file sets, checked. Lines are `NAME=value`, blank, or comments starting with #. Only
 * LD_LIBRARY_PATH (absolute folders; `~` isn't expanded) and PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 are allowed,
 * each at most once. Throws an Error naming the line for anything else.
 */
export function parseLocalEnv(text: string): Record<string, string> {
  const vars: Record<string, string> = {};
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const fail = (why: string): never => {
      throw new Error(`.env line ${i + 1}: ${why}`);
    };
    const eq = line.indexOf('=');
    if (eq < 0) fail('expected NAME=value');
    const name = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim();
    if (name !== LIBRARY_PATH && name !== SKIP_CHECK) fail(`only ${LIBRARY_PATH} and ${SKIP_CHECK} may be set, not "${name}"`);
    if (name in vars) fail(`${name} is set twice`);
    if (name === LIBRARY_PATH) {
      const folders = value.split(':');
      if (folders.some((f) => !f.startsWith('/'))) fail(`${LIBRARY_PATH} must list absolute folders, separated by colons`);
    }
    if (name === SKIP_CHECK && value !== '1') fail(`${SKIP_CHECK} must be 1`);
    vars[name] = value;
  });
  return vars;
}
