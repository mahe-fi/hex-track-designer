// Reading the Ubuntu package archive: which release to take packages from, its package lists, and the .deb files.

/** The Ubuntu archive for x86-64, over HTTPS. */
export const ARCHIVE = 'https://archive.ubuntu.com/ubuntu';

/** Ubuntu 24.04, whose browser builds Playwright uses on Linux systems it doesn't know. */
const DEFAULT_RELEASE = 'noble';

/** Distributions Playwright treats as Ubuntu (it picks their browser build by the Ubuntu release under them). */
const UBUNTU_LIKE = ['ubuntu', 'pop', 'neon', 'tuxedo', 'linuxmint'];

/** Where to take packages from: an Ubuntu release by code name, or a reason there is none. */
export type ArchiveRelease = { codename: string } | { unsupported: string };

/** The fields of /etc/os-release (lines `NAME=value`, the value optionally in quotes). */
export function parseOsRelease(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) fields[match[1]] = match[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return fields;
}

/**
 * The Ubuntu release whose packages fit Playwright's browsers on this system, from the text of /etc/os-release. On
 * Ubuntu and the distributions built on it, Playwright downloads browsers built for the Ubuntu release underneath, so
 * that release's packages fit. Debian has browser builds of its own, and `playwright install-deps` fills in its
 * libraries. Any other distribution (Fedora, Arch…) gets the Ubuntu 24.04 builds.
 */
export function archiveRelease(osRelease: string): ArchiveRelease {
  const fields = parseOsRelease(osRelease);
  const id = fields.ID ?? '';
  if (UBUNTU_LIKE.includes(id) || fields.UBUNTU_CODENAME) {
    const codename = fields.UBUNTU_CODENAME || fields.VERSION_CODENAME;
    return codename ? { codename } : { unsupported: 'this Ubuntu release has no code name in /etc/os-release' };
  }
  const family = [id, ...(fields.ID_LIKE ?? '').split(/\s+/)];
  if (family.includes('debian') || id === 'raspbian') {
    return { unsupported: 'on Debian, install them with `pnpm exec playwright install-deps` (needs administrator rights)' };
  }
  return { codename: DEFAULT_RELEASE };
}

/** The package lists to search, most recent first: updates, then security fixes, then the release itself. */
export function packageListUrls(codename: string, component: 'main' | 'universe'): string[] {
  return [`${codename}-updates`, `${codename}-security`, codename].map(
    (suite) => `${ARCHIVE}/dists/${suite}/${component}/binary-amd64/Packages.gz`,
  );
}

/** A package in the archive: its .deb file's path under ARCHIVE and the file's SHA-256 (hex). */
export interface ArchivePackage {
  filename: string;
  sha256: string;
}

/**
 * The packages in an archive package list (the uncompressed text of a Packages file), by name. The list is stanzas
 * of `Field: value` lines separated by blank lines; a stanza without a file name or checksum is left out.
 */
export function parsePackageList(text: string): Map<string, ArchivePackage> {
  const packages = new Map<string, ArchivePackage>();
  for (const stanza of text.split(/\n\s*\n/)) {
    const field = (name: string) => stanza.match(new RegExp(`^${name}: *(.+)$`, 'm'))?.[1].trim();
    const name = field('Package');
    const filename = field('Filename');
    const sha256 = field('SHA256');
    if (name && filename && sha256 && !packages.has(name)) packages.set(name, { filename, sha256 });
  }
  return packages;
}

/**
 * Finds a package in package lists searched in order, by its name or the same name with "t64" added (Ubuntu 24.04
 * renamed libraries whose time values grew to 64 bits, e.g. libssl3 → libssl3t64). Returns the name found and the
 * package, or undefined.
 */
export function findPackage(
  lists: Map<string, ArchivePackage>[],
  name: string,
): { name: string; package: ArchivePackage } | undefined {
  for (const candidate of [name, `${name}t64`]) {
    for (const list of lists) {
      const found = list.get(candidate);
      if (found) return { name: candidate, package: found };
    }
  }
  return undefined;
}

/**
 * The file data.tar.* in a .deb package, which holds the files the package installs. A .deb is an `ar` archive: an
 * 8-byte signature, then for each member a 60-byte header (name in bytes 0–15, size in decimal in bytes 48–57) and
 * the data, padded to an even length. Returns the member's name (its extension tells the compression) and contents;
 * throws if the file isn't an ar archive or has no data member.
 */
export function debDataMember(deb: Uint8Array): { name: string; data: Uint8Array } {
  const text = (start: number, end: number) => new TextDecoder('latin1').decode(deb.subarray(start, end));
  if (text(0, 8) !== '!<arch>\n') throw new Error('not a .deb package (no ar signature)');
  let offset = 8;
  while (offset + 60 <= deb.length) {
    const name = text(offset, offset + 16).trim().replace(/\/$/, '');
    const size = Number.parseInt(text(offset + 48, offset + 58).trim(), 10);
    if (!Number.isFinite(size) || offset + 60 + size > deb.length) throw new Error('damaged .deb package');
    if (name.startsWith('data.tar')) return { name, data: deb.subarray(offset + 60, offset + 60 + size) };
    offset += 60 + size + (size % 2);
  }
  throw new Error('the .deb package has no data.tar member');
}
