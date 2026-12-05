import { describe, expect, it } from 'vitest';
import { packageForSoname } from './packageNames.mts';

// Expected packages: the files in the real Ubuntu packages, unpacked from the archive (22.04 "jammy" and 24.04
// "noble"), and the libraries Playwright's browsers were found missing on WSL's Ubuntu 22.04 and on Fedora 45.
describe('packageForSoname', () => {
  it.each([
    ['libasound.so.2', 'libasound2'],
    ['libatomic.so.1', 'libatomic1'],
    ['libavif.so.13', 'libavif13'],
    ['libopus.so.0', 'libopus0'],
    ['libwebpdemux.so.2', 'libwebpdemux2'],
    ['libwebpmux.so.3', 'libwebpmux3'],
    ['libaom.so.3', 'libaom3'],
    ['libaspell.so.15', 'libaspell15'],
    ['libdav1d.so.5', 'libdav1d5'],
    ['libevdev.so.2', 'libevdev2'],
    ['libva.so.2', 'libva2'],
    ['libva-drm.so.2', 'libva-drm2'],
    ['libyuv.so.0', 'libyuv0'],
    ['libharfbuzz-icu.so.0', 'libharfbuzz-icu0'],
    ['libhyphen.so.0', 'libhyphen0'],
  ])('names the package after the library and its version: %s is in %s', (soname, pkg) => {
    expect(packageForSoname(soname)).toBe(pkg);
  });

  it.each([
    ['libenchant-2.so.2', 'libenchant-2-2'],
    ['libevent-2.1.so.7', 'libevent-2.1-7'],
    ['libmanette-0.2.so.0', 'libmanette-0.2-0'],
    ['libgudev-1.0.so.0', 'libgudev-1.0-0'],
    ['libhunspell-1.7.so.0', 'libhunspell-1.7-0'],
    ['liborc-0.4.so.0', 'liborc-0.4-0'],
    ['libgav1.so.0', 'libgav1-0'],
  ])('puts a hyphen before the version when the name ends in a digit: %s is in %s', (soname, pkg) => {
    expect(packageForSoname(soname)).toBe(pkg);
  });

  it.each([
    ['libicudata.so.74', 'libicu74'],
    ['libicui18n.so.74', 'libicu74'],
    ['libicuuc.so.70', 'libicu70'],
    ['libcrypto.so.3', 'libssl3'],
    ['libssl.so.3', 'libssl3'],
    ['libjpeg.so.8', 'libjpeg-turbo8'],
    ['libnss3.so', 'libnss3'],
    ['libnssutil3.so', 'libnss3'],
    ['libsmime3.so', 'libnss3'],
    ['libnspr4.so', 'libnspr4'],
    ['libplc4.so', 'libnspr4'],
    ['libflite.so.1', 'libflite1'],
    ['libflite_cmu_us_slt.so.1', 'libflite1'],
    ['libgstreamer-1.0.so.0', 'libgstreamer1.0-0'],
    ['libgstbase-1.0.so.0', 'libgstreamer1.0-0'],
    ['libgstgl-1.0.so.0', 'libgstreamer-gl1.0-0'],
    ['libgstvideo-1.0.so.0', 'libgstreamer-plugins-base1.0-0'],
    ['libgstpbutils-1.0.so.0', 'libgstreamer-plugins-base1.0-0'],
    ['libgstcodecparsers-1.0.so.0', 'libgstreamer-plugins-bad1.0-0'],
    ['libgstwebrtc-1.0.so.0', 'libgstreamer-plugins-bad1.0-0'],
    ['libxslt.so.1', 'libxslt1.1'],
    ['libexslt.so.0', 'libxslt1.1'],
    ['libGLESv2.so.2', 'libgles2'],
    ['libpspell.so.15', 'libaspell15'],
    ['libabsl_base.so.20210324', 'libabsl20210324'],
  ])('knows the libraries that break the naming rule: %s is in %s', (soname, pkg) => {
    expect(packageForSoname(soname)).toBe(pkg);
  });

  it('names nothing for a file that is not a versioned library', () => {
    expect(packageForSoname('libmozsandbox.so')).toBeUndefined();
    expect(packageForSoname('ld-linux-x86-64.so.2')).toBeUndefined();
    expect(packageForSoname('')).toBeUndefined();
  });
});
