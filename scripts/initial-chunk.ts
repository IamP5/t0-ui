// Keeps registry components and examples out of the docs app's initial bundle.
//
//   pnpm exec tsx scripts/initial-chunk.ts               build the docs app and check it
//   pnpm exec tsx scripts/initial-chunk.ts <stats.json>  check a metafile of `ng build docs --stats-json`
//
// A file under GUARDED that ships in the initial script must be in ALLOWED, with the reason the
// shell needs it before a route loads. scripts/initial-chunk.test.ts runs this in `pnpm test`.
// GUARDED holds folders, and the files of MOTION_LIB one by one.
//
// It reads the build's metafile and not the import statements, because Angular turns the imports
// of a `@defer` block into dynamic ones, which only the build knows.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SITE_UI_DIR, SOURCE_UI_DIR, UI_DIR } from '../verification/ui-dir';
import { docsBuild } from './docs-build';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENTRY = 'projects/docs/src/main.ts';

/**
 * The motion and gesture layer of `@/lib`: the policy, the spring, the gestures and the directives
 * over them. `button.ts` and `separator.ts` are in the initial script, and a motion they need is
 * CSS, so no import may lead from the shell to one of these files. The rest of the lib folder is
 * not guarded: `utils.ts` and `icon.ts` are rightly in the initial script, through the button.
 */
export const MOTION_LIB: readonly string[] = ['motion-policy', 'spring', 'gesture', 'presence', 'in-view', 'highlight', 'auto-size', 'flip', 'text'].map(
  (name) => `projects/registry/src/lib/${name}.ts`,
);

/** A folder ends in `/`, and every file under it is guarded. Any other entry is one file. */
export const GUARDED: readonly string[] = [`${UI_DIR}/`, `${SITE_UI_DIR}/`, `${SOURCE_UI_DIR}/`, 'projects/docs/src/app/examples/', ...MOTION_LIB];

const guarded = (file: string) => GUARDED.some((entry) => (entry.endsWith('/') ? file.startsWith(entry) : file === entry));

/** Guarded files the shell may load eagerly, each with why it cannot wait for a route. */
export const ALLOWED: Readonly<Record<string, string>> = {
  [`${SITE_UI_DIR}/button/button.ts`]:
    'The header draws its nav links, the search trigger, the GitHub link, the mode switcher and New on first paint, and the footer its links.',
  [`${SITE_UI_DIR}/separator/separator.ts`]: 'The header draws three separators on first paint.',
};

interface Import {
  readonly path: string;
  readonly kind: string;
}

/** The part of esbuild's metafile that the check reads. */
export interface Metafile {
  readonly inputs: Readonly<Record<string, { readonly imports: readonly Import[] }>>;
  readonly outputs: Readonly<
    Record<
      string,
      {
        readonly entryPoint?: string;
        readonly imports: readonly Import[];
        readonly inputs: Readonly<Record<string, { readonly bytesInOutput: number }>>;
      }
    >
  >;
}

export interface Leak {
  readonly file: string;
  readonly bytes: number;
  /** The static imports that lead from main.ts to the file. */
  readonly chain: readonly string[];
}

export interface InitialCheck {
  /** Source file to its bytes in the initial script, as the metafile counts them. */
  readonly initial: ReadonlyMap<string, number>;
  readonly leaks: readonly Leak[];
  /** Entries of the allow list that the initial script no longer holds. */
  readonly stale: readonly string[];
}

const isStatic = (entry: Import) => entry.kind !== 'dynamic-import';

/** The source files in main and in every chunk main imports statically. */
function initialInputs(meta: Metafile): Map<string, number> {
  const main = Object.keys(meta.outputs).find((name) => meta.outputs[name]!.entryPoint === ENTRY);
  if (!main) throw new Error(`the metafile has no output whose entry point is ${ENTRY}.`);
  const initial = new Map<string, number>();
  const seen = new Set([main]);
  for (const name of seen) {
    const output = meta.outputs[name];
    if (!output) continue;
    for (const [file, { bytesInOutput }] of Object.entries(output.inputs)) {
      if (bytesInOutput > 0) initial.set(file, (initial.get(file) ?? 0) + bytesInOutput);
    }
    for (const entry of output.imports) if (isStatic(entry)) seen.add(entry.path);
  }
  return initial;
}

function chainTo(meta: Metafile, file: string): string[] {
  const from = new Map<string, string | undefined>([[ENTRY, undefined]]);
  for (const current of from.keys()) {
    if (current === file) break;
    for (const entry of meta.inputs[current]?.imports ?? []) {
      if (isStatic(entry) && !from.has(entry.path)) from.set(entry.path, current);
    }
  }
  const chain: string[] = [];
  for (let at: string | undefined = file; at; at = from.get(at)) chain.unshift(at);
  return chain;
}

export function checkInitial(meta: Metafile, allowed: Readonly<Record<string, string>> = ALLOWED): InitialCheck {
  const initial = initialInputs(meta);
  const leaks = [...initial]
    .filter(([file]) => guarded(file) && !(file in allowed))
    .map(([file, bytes]) => ({ file, bytes, chain: chainTo(meta, file) }))
    .sort((a, b) => b.bytes - a.bytes);
  return { initial, leaks, stale: Object.keys(allowed).filter((file) => !initial.has(file)) };
}

export function report({ initial, leaks, stale }: InitialCheck): string {
  const lines: string[] = [];
  for (const leak of leaks) {
    lines.push(`${leak.file} is in the docs app's initial bundle (${leak.bytes} bytes). It got there by:`);
    lines.push(...leak.chain.map((file, index) => `  ${index ? '-> ' : ''}${file}`));
  }
  if (leaks.length)
    lines.push(
      'Load it with loadComponent, a dynamic import() or a @defer block. If the shell draws it before any route loads, add it to ALLOWED in scripts/initial-chunk.ts with the reason.',
    );
  for (const file of stale) lines.push(`${file} is in ALLOWED in scripts/initial-chunk.ts and no longer in the initial bundle. Remove the entry.`);
  if (!lines.length) {
    const held = [...initial].filter(([file]) => guarded(file));
    lines.push(`The initial bundle holds ${held.length} guarded files, all in ALLOWED: ${held.map(([file, bytes]) => `${file} (${bytes})`).join(', ')}.`);
  }
  return lines.join('\n');
}

/** The metafile of the browser bundle that a build with `--stats-json` wrote into `out`. */
export const readMetafile = (out: string) => JSON.parse(readFileSync(join(out, 'browser-stats.json'), 'utf8')) as Metafile;

/**
 * Builds the docs app and returns what `read` takes from the build. The site is in the `browser`
 * folder of `out`. A build made for this call alone is gone once this returns.
 */
export function buildDocs<T>(read: (out: string) => T, root: string = ROOT): T {
  const build = docsBuild(root);
  try {
    return read(build.out);
  } finally {
    build.done();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const stats = process.argv[2];
  const check = checkInitial(stats ? (JSON.parse(readFileSync(resolve(stats), 'utf8')) as Metafile) : buildDocs(readMetafile));
  console.log(report(check));
  process.exit(check.leaks.length || check.stale.length ? 1 : 0);
}
