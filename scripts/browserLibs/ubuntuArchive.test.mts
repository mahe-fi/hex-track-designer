import { describe, expect, it } from 'vitest';
import {
  archiveRelease,
  debDataMember,
  findPackage,
  packageListUrls,
  parseOsRelease,
  parsePackageList,
} from './ubuntuArchive.mts';

// Shortened copies of /etc/os-release from each system.
const UBUNTU_2204 = 'PRETTY_NAME="Ubuntu 22.04.5 LTS"\nNAME="Ubuntu"\nVERSION_ID="22.04"\nVERSION_CODENAME=jammy\nID=ubuntu\nID_LIKE=debian\nUBUNTU_CODENAME=jammy\n';
const MINT_22 = 'NAME="Linux Mint"\nVERSION_ID="22"\nID=linuxmint\nID_LIKE="ubuntu debian"\nVERSION_CODENAME=wilma\nUBUNTU_CODENAME=noble\n';
const FEDORA_45 = 'NAME="Fedora Linux"\nVERSION="45 (KDE Plasma Desktop Edition)"\nID=fedora\nVERSION_ID=45\n';
const DEBIAN_12 = 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nVERSION_ID="12"\nVERSION_CODENAME=bookworm\nID=debian\n';
const RASPBIAN = 'ID=raspbian\nID_LIKE=debian\nVERSION_CODENAME=bookworm\n';

describe('parseOsRelease', () => {
  it('reads fields with and without quotes and skips other lines', () => {
    expect(parseOsRelease('# comment\nID=ubuntu\nNAME="Ubuntu"\nX=\'single\'\n\n')).toEqual({
      ID: 'ubuntu',
      NAME: 'Ubuntu',
      X: 'single',
    });
  });
});

describe('archiveRelease', () => {
  it('takes the packages of the Ubuntu release itself on Ubuntu', () => {
    expect(archiveRelease(UBUNTU_2204)).toEqual({ codename: 'jammy' });
  });

  it('takes the Ubuntu release underneath a distribution built on Ubuntu, not its own code name', () => {
    expect(archiveRelease(MINT_22)).toEqual({ codename: 'noble' });
  });

  it('takes Ubuntu 24.04 on other distributions, whose browser builds Playwright takes from it', () => {
    expect(archiveRelease(FEDORA_45)).toEqual({ codename: 'noble' });
    expect(archiveRelease('')).toEqual({ codename: 'noble' });
  });

  it('points Debian to playwright install-deps, as Playwright has Debian builds of its own', () => {
    for (const text of [DEBIAN_12, RASPBIAN]) {
      const release = archiveRelease(text);
      expect(release).not.toHaveProperty('codename');
      expect(release).toHaveProperty('unsupported', expect.stringContaining('install-deps'));
    }
  });
});

describe('packageListUrls', () => {
  it('searches the updates, then the security fixes, then the release, over HTTPS', () => {
    expect(packageListUrls('noble', 'universe')).toEqual([
      'https://archive.ubuntu.com/ubuntu/dists/noble-updates/universe/binary-amd64/Packages.gz',
      'https://archive.ubuntu.com/ubuntu/dists/noble-security/universe/binary-amd64/Packages.gz',
      'https://archive.ubuntu.com/ubuntu/dists/noble/universe/binary-amd64/Packages.gz',
    ]);
  });
});

// Stanzas shortened from noble-updates/main's package list.
const PACKAGE_LIST = `Package: libicu74
Architecture: amd64
Version: 74.2-1ubuntu3.2
Filename: pool/main/i/icu/libicu74_74.2-1ubuntu3.2_amd64.deb
Size: 10872040
SHA256: 1111111111111111111111111111111111111111111111111111111111111111

Package: libssl3t64
Version: 3.0.13-0ubuntu3.18
Filename: pool/main/o/openssl/libssl3t64_3.0.13-0ubuntu3.18_amd64.deb
SHA256: 2222222222222222222222222222222222222222222222222222222222222222

Package: libicu74
Filename: pool/main/i/icu/libicu74_older_amd64.deb
SHA256: 3333333333333333333333333333333333333333333333333333333333333333

Package: no-checksum
Filename: pool/main/n/no-checksum.deb
`;

describe('parsePackageList', () => {
  it('reads each package file and checksum, keeping the first stanza for a name and leaving out incomplete ones', () => {
    const list = parsePackageList(PACKAGE_LIST);
    expect([...list.keys()]).toEqual(['libicu74', 'libssl3t64']);
    expect(list.get('libicu74')).toEqual({
      filename: 'pool/main/i/icu/libicu74_74.2-1ubuntu3.2_amd64.deb',
      sha256: '1111111111111111111111111111111111111111111111111111111111111111',
    });
  });

  it('reads an empty list as no packages', () => {
    expect(parsePackageList('').size).toBe(0);
  });
});

describe('findPackage', () => {
  const updates = parsePackageList('Package: libmanette-0.2-0\nFilename: updates.deb\nSHA256: aa\n');
  const release = parsePackageList(
    'Package: libmanette-0.2-0\nFilename: release.deb\nSHA256: bb\n\nPackage: libssl3t64\nFilename: ssl.deb\nSHA256: cc\n',
  );

  it('takes a package from the first list that has it', () => {
    expect(findPackage([updates, release], 'libmanette-0.2-0')).toEqual({
      name: 'libmanette-0.2-0',
      package: { filename: 'updates.deb', sha256: 'aa' },
    });
  });

  it('finds a package Ubuntu 24.04 renamed with t64', () => {
    expect(findPackage([updates, release], 'libssl3')?.name).toBe('libssl3t64');
  });

  it('finds nothing for a package in no list', () => {
    expect(findPackage([updates, release], 'libnothing1')).toBeUndefined();
  });
});

/** An ar archive member: 60-byte header (name, mtime, owner, group, mode, size, end marker), data, padding. */
function arMember(name: string, data: string): string {
  const header =
    `${name}/`.padEnd(16) + '0'.padEnd(12) + '0'.padEnd(6) + '0'.padEnd(6) + '100644'.padEnd(8) + String(data.length).padEnd(10) + '`\n';
  return header + data + (data.length % 2 === 1 ? '\n' : '');
}

const bytes = (text: string) => new TextEncoder().encode(text);

describe('debDataMember', () => {
  it('finds data.tar after the other members, stepping over the padding of an odd-sized one', () => {
    const deb = bytes(`!<arch>\n${arMember('debian-binary', '2.0\n')}${arMember('control.tar.zst', 'odd')}${arMember('data.tar.zst', 'DATA!')}`);
    const member = debDataMember(deb);
    expect(member.name).toBe('data.tar.zst');
    expect(new TextDecoder().decode(member.data)).toBe('DATA!');
  });

  it('refuses a file that is not an ar archive', () => {
    expect(() => debDataMember(bytes('PK\u0003\u0004 a zip file'))).toThrow(/ar signature/);
  });

  it('refuses a package with no data member', () => {
    expect(() => debDataMember(bytes(`!<arch>\n${arMember('debian-binary', '2.0\n')}`))).toThrow(/no data.tar/);
  });

  it('refuses a member longer than the file', () => {
    const cut = `!<arch>\n${arMember('data.tar.xz', 'twelve bytes')}`.slice(0, -4);
    expect(() => debDataMember(bytes(cut))).toThrow(/damaged/);
  });
});
