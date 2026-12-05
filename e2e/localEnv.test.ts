import { describe, expect, it } from 'vitest';
import { parseLocalEnv } from './localEnv';

const LIBS = '/home/you/.local/lib/browser-libs/usr/lib/x86_64-linux-gnu:/home/you/.local/lib/browser-libs/lib/x86_64-linux-gnu';

describe('parseLocalEnv', () => {
  it('reads the two allowed variables, skipping blank lines and comments', () => {
    const text = `# WSL browser libraries\n\nLD_LIBRARY_PATH=${LIBS}\r\nPLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1\n`;
    expect(parseLocalEnv(text)).toEqual({ LD_LIBRARY_PATH: LIBS, PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS: '1' });
  });

  it('accepts an empty file, or just one of the variables', () => {
    expect(parseLocalEnv('')).toEqual({});
    expect(parseLocalEnv('LD_LIBRARY_PATH=/opt/libs')).toEqual({ LD_LIBRARY_PATH: '/opt/libs' });
  });

  it('rejects any other variable, naming its line', () => {
    expect(() => parseLocalEnv(`LD_LIBRARY_PATH=${LIBS}\nNODE_OPTIONS=--inspect`)).toThrow(/line 2: .*"NODE_OPTIONS"/);
    expect(() => parseLocalEnv('ld_library_path=/opt/libs')).toThrow(/"ld_library_path"/);
  });

  it('rejects a line that is not NAME=value', () => {
    expect(() => parseLocalEnv('LD_LIBRARY_PATH /opt/libs')).toThrow(/line 1: expected NAME=value/);
  });

  it('rejects a variable set twice', () => {
    expect(() => parseLocalEnv('LD_LIBRARY_PATH=/a\nLD_LIBRARY_PATH=/b')).toThrow(/line 2: LD_LIBRARY_PATH is set twice/);
  });

  it('rejects library folders that are not absolute, as ~ is not expanded', () => {
    expect(() => parseLocalEnv('LD_LIBRARY_PATH=~/.local/lib/browser-libs')).toThrow(/absolute folders/);
    expect(() => parseLocalEnv('LD_LIBRARY_PATH=/opt/libs:relative/libs')).toThrow(/absolute folders/);
    expect(() => parseLocalEnv('LD_LIBRARY_PATH=/opt/libs:')).toThrow(/absolute folders/);
    expect(() => parseLocalEnv('LD_LIBRARY_PATH=')).toThrow(/absolute folders/);
  });

  it('rejects a host check setting other than 1', () => {
    expect(() => parseLocalEnv('PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=true')).toThrow(/must be 1/);
  });
});
