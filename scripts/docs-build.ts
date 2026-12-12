// One build of the docs app for every test file of a `vitest run` on the packages.
//
//   const build = docsBuild();   // the site is in join(build.out, 'browser')
//   build.done();                // when the file is done with it
//
// Nine test files check a build. Each one building its own ran ten `ng build docs` at once: on the
// maintainer's Mac, 24 GB, an otherwise idle `pnpm test:packages` left 0.0 GB free 15 seconds in and
// swapped 9.7 GB out. vitest.packages.config.ts names a folder for the run in T0_DOCS_BUILD. The
// first file to ask builds into it and the others wait for that build. Without the variable, as in
// `tsx scripts/initial-chunk.ts`, the caller gets a build of its own, which `done` removes.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SHARED_ENV = 'T0_DOCS_BUILD';
const POLL_MS = 200;

export interface DocsBuild {
  /** The output path of `ng build docs --stats-json`: the site is in `browser`, the metafile beside it. */
  readonly out: string;
  /** Removes the build unless the run shares it. */
  done(): void;
}

function build(out: string, root: string): void {
  for (const command of [['gen'], ['exec', 'ng', 'build', 'docs', '--stats-json', '--output-path', out]]) {
    const result = spawnSync('pnpm', command, { cwd: root, encoding: 'utf8' });
    if (result.status !== 0) throw new Error(`HARNESS: pnpm ${command.join(' ')} failed:\n${result.stdout}\n${result.stderr}`);
  }
}

const sleep = (ms: number) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Runs `pnpm gen` and builds the docs app, or returns the build this run already has. */
export function docsBuild(root: string = ROOT): DocsBuild {
  const shared = process.env[SHARED_ENV];
  if (!shared) {
    const out = mkdtempSync(join(tmpdir(), 't0-docs-build-'));
    try {
      build(out, root);
    } catch (error) {
      rmSync(out, { recursive: true, force: true });
      throw error;
    }
    return { out, done: () => rmSync(out, { recursive: true, force: true }) };
  }
  const out = join(shared, 'out');
  const built = join(shared, 'built');
  const failed = join(shared, 'failed');
  let mine = true;
  try {
    // mkdir is atomic: one file of the run makes the folder, and that file builds.
    mkdirSync(join(shared, 'building'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    mine = false;
  }
  if (mine) {
    try {
      build(out, root);
      writeFileSync(built, '');
    } catch (error) {
      writeFileSync(failed, (error as Error).message);
      throw error;
    }
  }
  while (!existsSync(built)) {
    if (existsSync(failed)) throw new Error(readFileSync(failed, 'utf8'));
    sleep(POLL_MS);
  }
  return { out, done: () => {} };
}
