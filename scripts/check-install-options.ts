// The command line of scripts/check-install.ts. With no option the check builds the registry and
// serves it itself. `--url <origin>` installs from a registry a site already serves under <origin>/r/,
// such as a deploy, and builds and serves nothing.

export interface CheckOptions {
  /** The origin that serves /r/, with no trailing slash, or null to build and serve the registry locally. */
  readonly registryUrl: string | null;
}

export const USAGE = 'Usage: pnpm registry:check [--url https://<host>]';

export function parseOptions(args: readonly string[]): CheckOptions {
  if (args.length === 0) return { registryUrl: null };
  const [flag, value, ...rest] = args;
  if (flag !== '--url' || value === undefined || rest.length > 0) throw new Error(USAGE);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`--url needs an absolute URL, not "${value}". ${USAGE}`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error(`--url needs http or https, not ${url.protocol}`);
  if (url.pathname !== '/' || url.search || url.hash || url.username || url.password)
    throw new Error(`--url takes the origin that serves /r/, such as https://example.com, not ${value}`);
  return { registryUrl: url.origin };
}
