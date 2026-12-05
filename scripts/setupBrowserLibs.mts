/**
 * Gives Playwright's browsers the system libraries this Linux system lacks, without administrator rights (README.md,
 * "The browsers' system libraries"). It asks ldd which libraries each installed browser can't find, downloads the Ubuntu
 * packages holding them from the Ubuntu archive, checks their SHA-256, and unpacks them into a cache shared by all
 * checkouts (~/.cache/hex-track-designer/browser-libs/<release>/). Then it links the missing libraries into one folder,
 * links WebKit's into WebKit's own folder (its start script replaces LD_LIBRARY_PATH), and writes .env (e2e/localEnv.ts)
 * in the checkout, with that folder for Firefox and Chromium if they need it.
 *
 *   pnpm setup:browser-libs      # also runs after `pnpm install`, with --postinstall
 *
 * Does nothing where no library is missing, on macOS and Windows, and on CI. Run again after a Playwright update
 * (`pnpm install` does): each new browser build needs its links again. With --postinstall it only reports problems
 * and never fails, so an install still finishes offline.
 */
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  closeSync,
  readdirSync,
  readlinkSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { gunzipSync, zstdDecompressSync } from 'node:zlib';
import { envFileText, isElf, parseLddMissing } from './browserLibs/missingLibs.mts';
import { packageForSoname } from './browserLibs/packageNames.mts';
import {
  ARCHIVE,
  type ArchivePackage,
  archiveRelease,
  debDataMember,
  findPackage,
  packageListUrls,
  parsePackageList,
} from './browserLibs/ubuntuArchive.mts';

const postinstall = process.argv.includes('--postinstall');

/** At most this many rounds of "find what's missing, fetch it": each round fills in what the last round's libraries need. */
const MAX_ROUNDS = 8;

/** A browser as installed by Playwright, with what ldd needs to check it. */
interface Browser {
  name: string;
  /** Its programs and libraries. */
  files: string[];
  /** File names inside the browser's own folder: those are never missing, even when ldd can't see them. */
  ownNames: Set<string>;
  /** For WebKit: the folder its start script puts on LD_LIBRARY_PATH, where its missing libraries are linked. */
  linkDir?: string;
  /** For WebKit: the library path its start script sets, which replaces any other. */
  libraryPath?: string;
}

function say(message: string): void {
  console.log(`browser libraries: ${message}`);
}

/** The folder Playwright keeps its browsers in (its own rule: PLAYWRIGHT_BROWSERS_PATH, else the user's cache). */
function browsersFolder(playwrightCore: string): string {
  const setting = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (setting === '0') return join(playwrightCore, '.local-browsers');
  if (setting) return setting;
  return join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'ms-playwright');
}

/** The folder of the playwright-core package that @playwright/test uses. */
function playwrightCoreFolder(): string {
  const fromHere = createRequire(import.meta.url);
  const fromTest = createRequire(fromHere.resolve('@playwright/test/package.json'));
  const fromPlaywright = createRequire(fromTest.resolve('playwright/package.json'));
  return dirname(fromPlaywright.resolve('playwright-core/package.json'));
}

/** Every regular file under a folder, following symbolic links to files but not to folders. */
function filesUnder(folder: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) found.push(...filesUnder(path));
    else if (entry.isFile() || (entry.isSymbolicLink() && existsSync(path) && statSync(path).isFile())) found.push(path);
  }
  return found;
}

function startsLikeElf(path: string): boolean {
  const head = new Uint8Array(4);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 4, 0);
  } finally {
    closeSync(fd);
  }
  return isElf(head);
}

/** The browsers of this Playwright version that are installed. WebKit is checked as the headless tests run it (WPE). */
function installedBrowsers(): Browser[] {
  const core = playwrightCoreFolder();
  const root = browsersFolder(core);
  const { browsers } = JSON.parse(readFileSync(join(core, 'browsers.json'), 'utf8')) as {
    browsers: { name: string; revision: string }[];
  };
  const found: Browser[] = [];
  for (const { name, revision } of browsers) {
    const folder = join(root, `${name.replaceAll('-', '_')}-${revision}`);
    if (!existsSync(join(folder, 'INSTALLATION_COMPLETE'))) continue;
    if (name === 'webkit') {
      const wpe = join(folder, 'minibrowser-wpe');
      const parts = ['bin', 'lib', 'sys/lib'].map((part) => join(wpe, part)).filter((part) => existsSync(part));
      const files = parts.flatMap((part) => readdirSync(part).map((file) => join(part, file)));
      const linkDir = join(wpe, 'sys/lib');
      found.push({
        name,
        files,
        ownNames: new Set(files.map((file) => file.slice(file.lastIndexOf('/') + 1))),
        linkDir,
        libraryPath: `${join(wpe, 'lib')}:${linkDir}`,
      });
    } else {
      const files = filesUnder(folder);
      found.push({ name, files, ownNames: new Set(files.map((file) => file.slice(file.lastIndexOf('/') + 1))) });
    }
  }
  return found;
}

/** Removes the links an earlier run put in WebKit's folder, so the check sees what WebKit lacks by itself. */
function removeOurLinks(folder: string, cacheRoot: string): void {
  if (!existsSync(folder)) return;
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (lstatSync(path).isSymbolicLink() && readlinkSync(path).startsWith(cacheRoot)) rmSync(path);
  }
}

/** The libraries a browser can't find, given a library path (undefined: the environment's own). */
function missingFor(browser: Browser, extraPath: string | undefined): string[] {
  const inherited = process.env.LD_LIBRARY_PATH;
  const libraryPath =
    browser.libraryPath ?? [inherited, extraPath].filter((part) => part !== undefined && part !== '').join(':');
  const missing = new Set<string>();
  for (const file of browser.files) {
    if (!existsSync(file) || !statSync(file).isFile() || !startsLikeElf(file)) continue;
    const result = spawnSync('ldd', [file], { env: { ...process.env, LD_LIBRARY_PATH: libraryPath }, encoding: 'utf8' });
    if (result.error) throw new Error(`could not run ldd (${result.error.message})`);
    for (const name of parseLddMissing(result.stdout)) if (!browser.ownNames.has(name)) missing.add(name);
  }
  return [...missing];
}

async function download(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/** Unpacks a .deb's files into a new folder (by way of a temporary one, so a half-unpacked package is never used). */
function unpackDeb(deb: Uint8Array, folder: string): void {
  const { name, data } = debDataMember(deb);
  let tar: Uint8Array;
  if (name.endsWith('.zst')) tar = zstdDecompressSync(data);
  else if (name.endsWith('.gz')) tar = gunzipSync(data);
  else if (name.endsWith('.xz')) {
    const xz = spawnSync('xz', ['-dc'], { input: data, maxBuffer: 1 << 30 });
    if (xz.status !== 0) throw new Error(`could not unpack ${name}: is xz installed?`);
    tar = xz.stdout;
  } else if (name === 'data.tar') tar = data;
  else throw new Error(`unknown package compression: ${name}`);
  const partial = `${folder}.partial`;
  rmSync(partial, { recursive: true, force: true });
  mkdirSync(partial, { recursive: true });
  const result = spawnSync('tar', ['-x', '-C', partial], { input: tar });
  if (result.status !== 0) throw new Error(`tar failed: ${result.stderr.toString()}`);
  renameSync(partial, folder);
}

/** The libraries in the unpacked packages, by file name. */
function unpackedLibraries(packagesDir: string): Map<string, string> {
  const libraries = new Map<string, string>();
  if (!existsSync(packagesDir)) return libraries;
  for (const name of readdirSync(packagesDir)) {
    if (name.endsWith('.partial')) continue;
    for (const file of filesUnder(join(packagesDir, name))) {
      const base = file.slice(file.lastIndexOf('/') + 1);
      if (/\.so(\.|$)/.test(base) && !libraries.has(base)) libraries.set(base, file);
    }
  }
  return libraries;
}

/** Points `link` at `target`, replacing an earlier link of ours; leaves a real file alone. */
function linkTo(link: string, target: string): void {
  if (existsSync(link) && !lstatSync(link).isSymbolicLink()) return;
  rmSync(link, { force: true });
  symlinkSync(target, link);
}

async function main(): Promise<void> {
  if (process.platform !== 'linux') return;
  const cacheRoot = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'hex-track-designer', 'browser-libs');
  for (const browser of installedBrowsers()) if (browser.linkDir) removeOurLinks(browser.linkDir, cacheRoot);
  // Listed again after the old links are gone, so that they don't count as the browser's own libraries.
  const browsers = installedBrowsers();
  if (browsers.length === 0) return;

  const release = archiveRelease(existsSync('/etc/os-release') ? readFileSync('/etc/os-release', 'utf8') : '');
  const releaseDir = join(cacheRoot, 'codename' in release ? release.codename : 'none');
  const packagesDir = join(releaseDir, 'packages');
  const libDir = join(releaseDir, 'lib');

  const lists: Map<string, ArchivePackage>[] = [];
  const listsLoaded = new Set<string>();
  const loadLists = async (component: 'main' | 'universe') => {
    if (!('codename' in release) || listsLoaded.has(component)) return;
    listsLoaded.add(component);
    for (const url of packageListUrls(release.codename, component)) {
      lists.push(parsePackageList(new TextDecoder().decode(gunzipSync(await download(url)))));
    }
  };

  let needsLibraryPath = false;
  let anythingMissing = false;
  const downloaded: string[] = [];
  const linked = new Set<string>();
  let unresolved: string[] = [];

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const missingWebkit = new Set<string>();
    const missingOthers = new Set<string>();
    for (const browser of browsers) {
      if (browser.linkDir) for (const name of missingFor(browser, undefined)) missingWebkit.add(name);
      else if (round === 0 || needsLibraryPath) {
        for (const name of missingFor(browser, round === 0 ? undefined : libDir)) missingOthers.add(name);
      }
    }
    if (round === 0) {
      needsLibraryPath = missingOthers.size > 0;
      anythingMissing = needsLibraryPath || missingWebkit.size > 0;
    }
    const missing = [...new Set([...missingWebkit, ...missingOthers])];
    if (missing.length === 0) {
      unresolved = [];
      break;
    }
    if (!('codename' in release)) {
      say(`missing ${missing.join(', ')}: ${release.unsupported}`);
      if (!postinstall) process.exitCode = 1;
      return;
    }

    let libraries = unpackedLibraries(packagesDir);
    for (const name of missing.filter((library) => !libraries.has(library))) {
      const wanted = packageForSoname(name);
      if (wanted === undefined) continue;
      await loadLists('main');
      let found = findPackage(lists, wanted);
      if (!found) {
        await loadLists('universe');
        found = findPackage(lists, wanted);
      }
      if (!found || existsSync(join(packagesDir, found.name))) continue;
      const deb = await download(`${ARCHIVE}/${found.package.filename}`);
      const sum = createHash('sha256').update(deb).digest('hex');
      if (sum !== found.package.sha256) throw new Error(`${found.package.filename}: checksum does not match the archive's`);
      unpackDeb(deb, join(packagesDir, found.name));
      downloaded.push(found.name);
    }
    libraries = unpackedLibraries(packagesDir);

    mkdirSync(libDir, { recursive: true });
    let progress = false;
    unresolved = [];
    for (const name of missing) {
      const file = libraries.get(name);
      if (file === undefined) {
        unresolved.push(name);
        continue;
      }
      const link = join(libDir, name);
      if (!linked.has(name)) {
        linkTo(link, file);
        linked.add(name);
        progress = true;
      }
      if (missingWebkit.has(name)) {
        for (const browser of browsers) {
          if (browser.linkDir && !existsSync(join(browser.linkDir, name))) {
            linkTo(join(browser.linkDir, name), link);
            progress = true;
          }
        }
      }
    }
    if (!progress) break;
  }

  if (!anythingMissing) return;
  writeFileSync('.env', envFileText(needsLibraryPath ? libDir : undefined));
  const fetched = downloaded.length > 0 ? `; downloaded ${downloaded.join(', ')}` : '';
  if (!postinstall || downloaded.length > 0 || unresolved.length > 0) {
    say(`linked ${linked.size} libraries from ${releaseDir}${fetched}; wrote .env`);
  }
  if (unresolved.length > 0) {
    say(`still missing ${unresolved.join(', ')}: install them with your package manager`);
    if (!postinstall) process.exitCode = 1;
  }
}

try {
  await main();
} catch (error) {
  say(`${error instanceof Error ? error.message : String(error)}`);
  if (postinstall) say('the browser tests may not start; run `pnpm setup:browser-libs` to try again');
  else process.exitCode = 1;
}
