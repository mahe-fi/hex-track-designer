// Which Ubuntu package holds a shared library, from the library's file name (its soname, as ldd prints it).

/**
 * Libraries whose package isn't named by Debian's rule (see packageForSoname). Checked in order, so a narrower pattern
 * comes before a wider one: the GStreamer core and base libraries before the catch-all for the "bad" plugins.
 */
const EXCEPTIONS: [RegExp, (match: RegExpMatchArray) => string][] = [
  [/^libicu(?:data|i18n|io|test|tu|uc)\.so\.(\d+)$/, (m) => `libicu${m[1]}`],
  [/^lib(?:crypto|ssl)\.so\.3$/, () => 'libssl3'],
  [/^libjpeg\.so\.8$/, () => 'libjpeg-turbo8'],
  [/^lib(?:nss3|nssutil3|smime3|ssl3|softokn3|freebl3|freeblpriv3|nssdbm3|nssckbi)\.so$/, () => 'libnss3'],
  [/^lib(?:nspr4|plc4|plds4)\.so$/, () => 'libnspr4'],
  [/^libflite(?:_\w+)?\.so\.1$/, () => 'libflite1'],
  [/^libgst(?:reamer|base|check|controller|net)-1\.0\.so\.0$/, () => 'libgstreamer1.0-0'],
  [/^libgstgl-1\.0\.so\.0$/, () => 'libgstreamer-gl1.0-0'],
  [
    /^libgst(?:allocators|app|audio|fft|pbutils|riff|rtp|rtsp|sdp|tag|video)-1\.0\.so\.0$/,
    () => 'libgstreamer-plugins-base1.0-0',
  ],
  [/^libgst\w+-1\.0\.so\.0$/, () => 'libgstreamer-plugins-bad1.0-0'],
  [/^libe?xslt\.so\.\d+$/, () => 'libxslt1.1'],
  [/^libGLESv2\.so\.2$/, () => 'libgles2'],
  [/^libpspell\.so\.15$/, () => 'libaspell15'],
  [/^libabsl_\w+\.so\.(\d+)$/, (m) => `libabsl${m[1]}`],
];

/**
 * The Ubuntu (Debian) package that holds a shared library, e.g. "libmanette-0.2.so.0" → "libmanette-0.2-0", or
 * undefined if the name says nothing about it. Debian's rule names the package after the soname: the library name
 * followed by its version, with a hyphen between them when the name ends in a digit. A short list covers the
 * libraries the browsers need that break the rule. The name is the one in the archive before Ubuntu 24.04, which added
 * "t64" to some (libssl3t64); findPackage tries both.
 */
export function packageForSoname(soname: string): string | undefined {
  for (const [pattern, name] of EXCEPTIONS) {
    const match = soname.match(pattern);
    if (match) return name(match);
  }
  const match = soname.match(/^(lib[\w.+-]*?)\.so\.(\d+(?:\.\d+)*)$/);
  if (!match) return undefined;
  const [, library, version] = match;
  const separator = /\d$/.test(library) ? '-' : '';
  return `${library}${separator}${version}`.toLowerCase();
}
