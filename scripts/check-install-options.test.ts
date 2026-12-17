import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { STYLE_PRESETS, encodePreset } from '../packages/theme/src';
import { USAGE, parseOptions } from './check-install-options';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('the options of the install check', () => {
  it('builds and serves the registry itself when given none', () => {
    expect(parseOptions([])).toEqual({ registryUrl: null, style: null, preset: null });
  });

  it('installs from the origin --url names, without a trailing slash', () => {
    expect(parseOptions(['--url', 'https://t0.example'])).toEqual({ registryUrl: 'https://t0.example', style: null, preset: null });
    expect(parseOptions(['--url', 'https://t0.example/'])).toEqual({ registryUrl: 'https://t0.example', style: null, preset: null });
    expect(parseOptions(['--url', 'http://127.0.0.1:6260'])).toEqual({ registryUrl: 'http://127.0.0.1:6260', style: null, preset: null });
  });

  it('sets the app up from the folder of the style --style names, with --url or without', () => {
    expect(parseOptions(['--style', 'nova'])).toEqual({ registryUrl: null, style: 'nova', preset: null });
    expect(parseOptions(['--style', 'sera', '--url', 'https://t0.example'])).toEqual({ registryUrl: 'https://t0.example', style: 'sera', preset: null });
    expect(parseOptions(['--url', 'https://t0.example', '--style', 'rhea'])).toEqual({ registryUrl: 'https://t0.example', style: 'rhea', preset: null });
  });

  it('sets the app up from the code --preset names, which holds its style', () => {
    const value = { ...STYLE_PRESETS.lyra, shadow: 'hard' } as const;
    const code = encodePreset(value);
    expect(parseOptions(['--preset', code])).toEqual({ registryUrl: null, style: null, preset: { code, value } });
    expect(() => parseOptions(['--preset', 'zz!'])).toThrow('--preset needs a preset code of /create, not "zz!"');
    expect(() => parseOptions(['--preset', code, '--style', 'lyra'])).toThrow(USAGE);
  });

  it('refuses a style the registry does not serve, and an option given twice', () => {
    expect(() => parseOptions(['--style'])).toThrow(USAGE);
    expect(() => parseOptions(['--style', 'new-york'])).toThrow('--style needs one of t0, vega, nova, maia, lyra, mira, luma, sera, rhea, not "new-york"');
    expect(() => parseOptions(['--style', 'ui-sdk-nova'])).toThrow('--style needs one of');
    expect(() => parseOptions(['--style', 'nova', '--style', 'rhea'])).toThrow(USAGE);
    expect(() => parseOptions(['--url', 'https://a.dev', '--url', 'https://b.dev'])).toThrow(USAGE);
  });

  it('refuses anything but one origin', () => {
    expect(() => parseOptions(['--url'])).toThrow(USAGE);
    expect(() => parseOptions(['--registry', 'https://a.dev'])).toThrow(USAGE);
    expect(() => parseOptions(['--url', 'https://a.dev', 'extra'])).toThrow(USAGE);
    expect(() => parseOptions(['--url', 'a.dev'])).toThrow('needs an absolute URL');
    expect(() => parseOptions(['--url', 'ftp://a.dev'])).toThrow('needs http or https');
    expect(() => parseOptions(['--url', 'https://a.dev/r'])).toThrow('the origin that serves /r/');
    expect(() => parseOptions(['--url', 'https://a.dev/?x=1'])).toThrow('the origin that serves /r/');
  });

  it('stops the check with exit 2 before it builds, serves or fetches anything when an option is wrong', () => {
    let status = 0;
    let stderr = '';
    try {
      execFileSync(join(ROOT, 'node_modules/.bin/tsx'), ['scripts/check-install.ts', '--url', 'not-a-url'], { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' });
    } catch (error) {
      ({ status, stderr } = error as { status: number; stderr: string });
    }
    expect(status).toBe(2);
    expect(stderr).toContain('--url needs an absolute URL, not "not-a-url"');
  });
});
