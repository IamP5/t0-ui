// The command line of scripts/check-install.ts. With no option the check builds the registry and
// serves it itself, and sets the app up from the flat `r/init.json`, which is the default style.
// `--url <origin>` installs from a registry a site already serves under <origin>/r/, such as a
// deploy, and builds and serves nothing. `--style <name>` sets the app up from the folder of that
// style, `r/styles/ui-sdk-<name>/init.json`. `--preset <code>` sets it up from `r/init?preset=<code>`,
// as the create page does, so the code names the style and --style cannot stand beside it.
import { decodePreset, settlePreset, type ThemePreset } from '../packages/theme/src';
import { STYLE_NAMES } from './style-patches';

type StyleName = (typeof STYLE_NAMES)[number];

export interface CheckOptions {
  /** The origin that serves /r/, with no trailing slash, or null to build and serve the registry locally. */
  readonly registryUrl: string | null;
  /** The style whose folder the app is set up from, or null to set it up from the flat registry. */
  readonly style: StyleName | null;
  /** The preset code the app is set up from, and what it holds, or null to set it up from a static `init`. */
  readonly preset: { readonly code: string; readonly value: ThemePreset } | null;
}

export const USAGE = `Usage: pnpm registry:check [--url https://<host>] [--style ${STYLE_NAMES.join('|')} | --preset <code>]`;

function origin(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`--url needs an absolute URL, not "${value}". ${USAGE}`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error(`--url needs http or https, not ${url.protocol}`);
  if (url.pathname !== '/' || url.search || url.hash || url.username || url.password)
    throw new Error(`--url takes the origin that serves /r/, such as https://example.com, not ${value}`);
  return url.origin;
}

export function parseOptions(args: readonly string[]): CheckOptions {
  let registryUrl: string | null = null;
  let style: StyleName | null = null;
  let preset: CheckOptions['preset'] = null;
  const seen = new Set<string>();
  for (let at = 0; at < args.length; at += 2) {
    const flag = args[at]!;
    const value = args[at + 1];
    if (!['--url', '--style', '--preset'].includes(flag) || value === undefined || seen.has(flag)) throw new Error(USAGE);
    seen.add(flag);
    if (flag === '--url') registryUrl = origin(value);
    else if (flag === '--preset') {
      const decoded = decodePreset(value);
      if (!decoded.ok) throw new Error(`--preset needs a preset code of /create, not "${value}". ${USAGE}`);
      preset = { code: value, value: settlePreset(decoded.preset) };
    } else if ((STYLE_NAMES as readonly string[]).includes(value)) style = value as StyleName;
    else throw new Error(`--style needs one of ${STYLE_NAMES.join(', ')}, not "${value}". ${USAGE}`);
  }
  if (style && preset) throw new Error(USAGE);
  return { registryUrl, style, preset };
}
