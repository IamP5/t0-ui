// Bundles scripts/init-preset.ts into the Vercel function that answers /r/init?preset=<code>.
// Usage: pnpm exec tsx scripts/build-init-function.ts --out <deploy folder>/api [--from dist/docs/browser]
//
// The deploy folder holds vercel.json, dist/docs/browser and api/init.mjs. vercel.json sends /r/init
// to the function. It is one file with its data inside, because a deploy installs no packages: the
// address and the `init` item come from the build at --from, so the function and the files agree.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { BuiltItem, InitSource } from './init-preset';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// The esbuild that tsx brings. The repo has no dependency of its own on it.
const { build } = createRequire(createRequire(import.meta.url).resolve('tsx/package.json'))('esbuild') as {
  build(options: Record<string, unknown>): Promise<unknown>;
};

/** What the function of the build in `dir` answers from. */
export function initSource(dir: string): InitSource {
  const read = (name: string) => {
    const file = join(dir, 'r', name);
    if (!existsSync(file)) throw new Error(`${file} is missing: run pnpm registry:build before pnpm build.`);
    return JSON.parse(readFileSync(file, 'utf8')) as unknown;
  };
  return { url: (read('registry.json') as { homepage: string }).homepage, init: read('init.json') as BuiltItem };
}

/** Writes `init.mjs` into the folder `out`, and returns its path. */
export async function buildInitFunction(source: InitSource, out: string): Promise<string> {
  const outfile = join(out, 'init.mjs');
  await build({
    stdin: {
      contents: `import { answerInit } from './init-preset';\nconst source = ${JSON.stringify(source)};\nexport const GET = (request) => answerInit(source, request);\n`,
      resolveDir: join(ROOT, 'scripts'),
      loader: 'js',
    },
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    logLevel: 'warning',
  });
  return outfile;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const given = (flag: string) => {
    const at = process.argv.indexOf(flag);
    return at === -1 ? undefined : process.argv[at + 1];
  };
  const out = given('--out');
  if (!out) {
    console.error('Usage: pnpm exec tsx scripts/build-init-function.ts --out <deploy folder>/api [--from dist/docs/browser]');
    process.exit(2);
  }
  const source = initSource(resolve(given('--from') ?? join(ROOT, 'dist/docs/browser')));
  void buildInitFunction(source, resolve(out)).then((file) => console.log(`wrote ${file}, which answers ${source.url}/r/init?preset=<code>`));
}
