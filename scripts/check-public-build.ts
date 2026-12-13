// Checks a docs build made for a public address before it is deployed (step 3 of the beta plan).
// Usage: T0_REGISTRY_URL=<url> pnpm registry:build && pnpm build && pnpm exec tsx scripts/check-public-build.ts --url <url>
//
// It fails when the build was made for another address, or when anything a tester reads names a local
// server or says the registry is not deployed:
//   - every .json under dist/docs/browser/r, at any depth, and llms.txt: no localhost or 127.0.0.1 at all.
//     r/registry.json has `homepage` <url>, and so has the registry.json of every style that
//     r/styles/index.json lists, in r/styles/<name>/. An app's `@t0` namespace reads those folders, so a
//     build without them installs nothing.
//   - each docs page's generated data (projects/docs/src/app/docs/generated/pages, which the build
//     compiled): its markdown, from which its nodes are compiled, names a local server only as often as
//     LOCAL_EXAMPLES allows, where the page describes a server you run yourself.
//   - all of the above and every script of the built app: no "not deployed".
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist/docs/browser');
const PAGES = join(ROOT, 'projects/docs/src/app/docs/generated/pages');

export const LOCAL = /localhost|127\.0\.0\.1/g;
const NOT_DEPLOYED = /not (yet )?deployed/i;
const PAGE_START = 'export const page: DocPage = ';

/** The pages that may name a local server, how often, and why. Each mention describes a server you run yourself. */
export const LOCAL_EXAMPLES: Readonly<Record<string, { readonly count: number; readonly why: string }>> = {
  cli: { count: 1, why: 'the default of T0_REGISTRY_URL, for a registry built from a clone' },
  'registry/getting-started': { count: 10, why: 'the default of T0_REGISTRY_URL, and testing a registry served by `pnpm start`' },
  'registry/namespace': { count: 1, why: 'the CLI fetching http:// addresses while you develop' },
  'registry/authentication': { count: 3, why: 'a request handler that parses req.url, and testing an authenticated registry locally' },
  'registry/registry-item-json': { count: 1, why: 'an environment variable of a local API in an envVars example' },
};

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

export interface BuildOutput {
  /** Every .json file under `r/`, by its path from there, such as `button.json` and `styles/ui-sdk-nova/button.json`. */
  readonly registry: ReadonlyMap<string, string>;
  readonly llms: string | undefined;
  readonly pages: ReadonlyMap<string, { readonly markdown: string; readonly text: string }>;
  readonly scripts: ReadonlyMap<string, string>;
}

export function findProblems(url: string, out: BuildOutput): string[] {
  const problems: string[] = [];
  const styles = out.registry.get('styles/index.json');
  if (!styles) problems.push('r/styles/index.json is missing: run pnpm registry:build before pnpm build.');
  const folders = ['', ...(styles ? (JSON.parse(styles) as { name: string }[]).map((style) => `styles/${style.name}/`) : [])];
  for (const folder of folders) {
    const index = out.registry.get(`${folder}registry.json`);
    if (!index) problems.push(`r/${folder}registry.json is missing: run pnpm registry:build before pnpm build.`);
    else {
      const homepage = (JSON.parse(index) as { homepage?: string }).homepage;
      if (homepage !== url) problems.push(`r/${folder}registry.json was built for ${homepage}, not ${url}: run T0_REGISTRY_URL=${url} pnpm registry:build.`);
    }
  }
  for (const [name, text] of out.registry) if (count(text, LOCAL)) problems.push(`r/${name} names a local server ${count(text, LOCAL)} time(s).`);
  if (out.llms === undefined) problems.push('llms.txt is missing.');
  else {
    if (count(out.llms, LOCAL)) problems.push(`llms.txt names a local server ${count(out.llms, LOCAL)} time(s).`);
    if (!out.llms.includes(url)) problems.push(`llms.txt does not name ${url}.`);
    if (NOT_DEPLOYED.test(out.llms)) problems.push('llms.txt says the registry is not deployed.');
  }
  for (const [slug, page] of out.pages) {
    const found = count(page.markdown, LOCAL);
    const allowed = LOCAL_EXAMPLES[slug]?.count ?? 0;
    if (found !== allowed) problems.push(`docs page ${slug} names a local server ${found} time(s), where LOCAL_EXAMPLES allows ${allowed}.`);
    if (NOT_DEPLOYED.test(page.text)) problems.push(`docs page ${slug} says the registry is not deployed.`);
  }
  const install = out.pages.get('installation/angular');
  if (!install?.markdown.includes(url)) problems.push(`docs page installation/angular does not name ${url}.`);
  for (const [name, text] of out.scripts) if (NOT_DEPLOYED.test(text)) problems.push(`${name} says the registry is not deployed.`);
  return problems;
}

export function readBuild(): BuildOutput {
  const read = (dir: string, keep: (name: string) => boolean) =>
    new Map(existsSync(dir) ? readdirSync(dir).filter(keep).map((name) => [name, readFileSync(join(dir, name), 'utf8')] as const) : []);
  const pages = new Map(
    [...read(PAGES, (name) => name.endsWith('.ts'))].map(([, module]) => {
      const page = JSON.parse(module.slice(module.indexOf('{', module.indexOf(PAGE_START)), module.lastIndexOf('}') + 1)) as { slug: string; markdown: string };
      return [page.slug, { markdown: page.markdown, text: module }] as const;
    }),
  );
  const r = join(DIST, 'r');
  const registry = new Map(
    existsSync(r)
      ? (readdirSync(r, { recursive: true }) as string[])
          .filter((path) => path.endsWith('.json'))
          .sort()
          .map((path) => [path.split('\\').join('/'), readFileSync(join(r, path), 'utf8')] as const)
      : [],
  );
  return {
    registry,
    llms: existsSync(join(DIST, 'llms.txt')) ? readFileSync(join(DIST, 'llms.txt'), 'utf8') : undefined,
    pages,
    scripts: read(DIST, (name) => name.endsWith('.js')),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--url');
  const url = at === -1 ? undefined : process.argv[at + 1]?.replace(/\/+$/, '');
  if (!url || !/^https?:\/\/[^/]+$/.test(url)) {
    console.error('Usage: pnpm exec tsx scripts/check-public-build.ts --url https://<host>');
    process.exit(2);
  }
  const problems = findProblems(url, readBuild());
  for (const problem of problems) console.log(`FAIL ${problem}`);
  console.log(problems.length ? `\n${problems.length} problem(s): this build is not ready for ${url}.` : `PASS the build is made for ${url}.`);
  process.exit(problems.length ? 1 : 0);
}
