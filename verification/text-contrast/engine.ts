// Loads packages/theme/src from source text held in memory, so `check.ts --prove` can run the
// real theme engine with one file broken and never write to disk. The plain check does not use
// this: it imports the engine as any other code does. `--prove` compares the two on an unbroken
// copy first, so a difference between this loader and a normal import shows up as a failure.
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';

import type { SourceReader } from './source';

export type Engine = typeof import('../../packages/theme/src');

const requireFromHere = createRequire(import.meta.url);

/** Evaluates `entry` and everything it imports by relative path, reading each file with `read`. */
export function loadEngine(entry: string, read: SourceReader): Engine {
  const loaded = new Map<string, { exports: Record<string, unknown> }>();
  const load = (path: string): Record<string, unknown> => {
    const cached = loaded.get(path);
    if (cached) return cached.exports;
    const module = { exports: {} as Record<string, unknown> };
    loaded.set(path, module);
    const { outputText } = ts.transpileModule(read(path), {
      fileName: path,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const requireFrom = (specifier: string): unknown => {
      if (!specifier.startsWith('.')) return requireFromHere(specifier);
      const base = resolve(dirname(path), specifier);
      const found = [`${base}.ts`, join(base, 'index.ts')].find(existsSync);
      if (!found) throw new Error(`${path} imports ${specifier}, which is not a .ts file`);
      return load(found);
    };
    new Function('exports', 'require', 'module', outputText)(module.exports, requireFrom, module);
    return module.exports;
  };
  return load(entry) as Engine;
}
