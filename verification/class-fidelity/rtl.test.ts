// The right-to-left row of the house table: rtl.ts is shadcn's own transform, K6 asks a part for
// what that transform writes, and rtl-apply.ts writes it into a part.
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

import type { ShadcnClasses } from '../../scripts/gen-shadcn-classes';
import type { Token, Unit } from '../class-tokens/extract';
import { checkFolder, loadContext } from './check';
import { compare, housed, type Input } from './compare';
import { physicalOf, rtlTokens, turns } from './rtl';
import { PHYSICAL, applyToMeta, applyToSource } from './rtl-apply';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** `applyRtlMapping` of the `shadcn` package this repo installs, which keeps it in a package of its own. */
async function upstream(): Promise<(classes: string) => string> {
  const shadcn = createRequire(join(ROOT, 'package.json')).resolve('shadcn');
  const path = createRequire(realpathSync(shadcn)).resolve('@shadcn/registry/internal/transformers/transform-rtl');
  return ((await import(pathToFileURL(path).href)) as { applyRtlMapping: (classes: string) => string }).applyRtlMapping;
}

const token = (text: string): Token => ({ file: 'x.ts', token: text, start: -1, line: 1, where: 'x' });
const part = (name: string, tokens: string): Unit => ({ name, kind: 'part', segments: { '': tokens.split(' ').filter(Boolean).map(token) } });
const input = (shadcn: string, t0: string, rows?: unknown): Input => ({
  parts: { Card: { exported: true, elements: [{ tag: 'div', tokens: shadcn.split(' ').filter(Boolean) }] } },
  rules: { 'cn-card': ['rounded-xl', 'pl-2'] },
  units: [part('Card', t0)],
  standIn: (name) => name,
  rows,
});

describe("shadcn's transform for right to left", () => {
  it('writes what the shadcn package writes, for every token of shadcn and of the registry', async () => {
    const applyRtlMapping = await upstream();
    const context = loadContext(ROOT);
    const tokens = new Set<string>();
    const classes = JSON.parse(readFileSync(join(ROOT, 'projects/registry/shadcn-classes.json'), 'utf8')) as ShadcnClasses;
    JSON.stringify(classes, (_key, value: unknown) => {
      if (typeof value === 'string') for (const entry of value.split(/\s+/)) tokens.add(entry);
      return value;
    });
    for (const name of Object.keys(classes.rules)) tokens.add(name);
    for (const local of context.locals) for (const entry of checkFolder(local.folder, context).tokens) tokens.add(entry.token);
    for (const entry of ['!pl-2', 'pl-2!', 'border-ring', 'data-[side=left]:-right-1', 'data-[side=inline-start]:slide-in-from-right-2', 'space-x-2', 'sm:divide-x-2', 'rtl:ml-2', 'ltr:pl-2', 'left-1/2', 'bg-red-500/50'])
      tokens.add(entry);
    expect(tokens.size).toBeGreaterThan(2000);
    const differs = [...tokens].filter((entry) => entry !== '' && rtlTokens(entry).join(' ') !== applyRtlMapping(entry));
    expect(differs).toEqual([]);
    expect([...tokens].filter(turns).length).toBeGreaterThan(100);
  });

  it('finds the physical token a logical one was written for', () => {
    expect(physicalOf('ps-2')).toBe('pl-2');
    expect(physicalOf('data-inset:-ms-1')).toBe('data-inset:-ml-1');
    expect(physicalOf('rounded-ss-sm')).toBe('rounded-tl-sm');
    expect(physicalOf('border-s')).toBe('border-l');
    expect(physicalOf('start-1/2')).toBe('left-1/2');
    expect(physicalOf('border-solid')).toBeUndefined();
    expect(physicalOf('flex')).toBeUndefined();
    expect(physicalOf('rtl:rotate-180')).toBeUndefined();
  });
});

describe('the right-to-left row of the house table', () => {
  it('turns each physical token of shadcn into the token shadcn add writes', () => {
    expect(housed(['pl-2', 'right-3', 'rounded-r-md', 'border-l-0', 'text-left', 'ml-auto', 'flex'], {})).toEqual(['ps-2', 'end-3', 'rounded-e-md', 'border-s-0', 'text-start', 'ms-auto', 'flex']);
    expect(housed(['-translate-x-1/2', 'cn-rtl-flip', 'size-4'], {})).toEqual(['-translate-x-1/2', 'rtl:translate-x-1/2', 'rtl:rotate-180', 'size-4']);
  });

  it('rewrites what another row wrote, and the tokens of a cn-* rule', () => {
    expect(housed(['disabled:pl-2', 'group-data-vertical/carousel:-translate-x-1/2'], {})).toEqual([
      'data-disabled:ps-2',
      'group-data-[orientation=vertical]/carousel:-translate-x-1/2',
      'rtl:group-data-[orientation=vertical]/carousel:translate-x-1/2',
    ]);
    expect(housed(['cn-card'], { 'cn-card': ['rounded-xl', 'pl-2'] })).toEqual(['rounded-xl', 'ps-2']);
  });

  it('passes a part that writes the logical token and fails one that keeps the physical token', () => {
    expect(compare(input('cn-card right-3', 'rounded-xl ps-2 end-3')).findings).toEqual([]);
    expect(compare(input('cn-card right-3', 'rounded-xl ps-2 right-3')).findings).toEqual(['Card: shadcn writes, t0 does not: end-3', 'Card: t0 writes, shadcn does not: right-3']);
    expect(compare(input('cn-card', 'rounded-xl pl-2')).findings).toEqual(['Card: shadcn writes, t0 does not: ps-2', 'Card: t0 writes, shadcn does not: pl-2']);
  });

  it('fails a part that drops the rtl: token of a flipped icon or of a translate', () => {
    expect(compare(input('cn-rtl-flip size-4', 'size-4 rtl:rotate-180')).findings).toEqual([]);
    expect(compare(input('cn-rtl-flip size-4', 'size-4')).findings).toEqual(['Card: shadcn writes, t0 does not: rtl:rotate-180']);
    expect(compare(input('-translate-x-1/2', '-translate-x-1/2')).findings).toEqual(['Card: shadcn writes, t0 does not: rtl:translate-x-1/2']);
  });

  it('still leaves alone a token of another row that t0 keeps as shadcn writes it', () => {
    expect(compare(input('disabled:opacity-50', 'disabled:opacity-50')).findings).toEqual([]);
    expect(compare(input('disabled:pl-2', 'disabled:ps-2')).findings).toEqual([]);
  });
});

describe('rtl-apply', () => {
  const source = "const a = 'flex pl-2 -translate-x-1/2 border-ring';\nconst b = `<svg class=\"ml-auto\" />`;\n";
  const at = (text: string, entry: string) => ({ start: text.indexOf(entry), token: entry });

  it('writes the transform into a source file, and nothing more on a second run', () => {
    const once = applyToSource(source, ['pl-2', '-translate-x-1/2', 'ml-auto'].map((entry) => at(source, entry)));
    expect(once.text).toBe("const a = 'flex ps-2 -translate-x-1/2 rtl:translate-x-1/2 border-ring';\nconst b = `<svg class=\"ms-auto\" />`;\n");
    expect(once.changed).toBe(3);
    const twice = applyToSource(once.text, [at(once.text, '-translate-x-1/2')]);
    expect(twice).toEqual({ text: once.text, changed: 0 });
  });

  it('rewrites the token lists of classDifferences and keeps the rest of the file', () => {
    const meta = '{\n  "classDifferences": [\n    { "part": "X", "shadcn": ["pl-2", "-translate-x-1/2"], "t0": [\n        "ml-4"\n      ], "reason": "pl-2 is said here" }\n  ]\n}\n';
    const once = applyToMeta(meta);
    expect(once).toBe(
      '{\n  "classDifferences": [\n    { "part": "X", "shadcn": ["ps-2", "-translate-x-1/2", "rtl:translate-x-1/2"], "t0": [\n        "ms-4"\n      ], "reason": "pl-2 is said here" }\n  ]\n}\n',
    );
    expect(applyToMeta(once)).toBe(once);
    expect(applyToMeta(meta, ['ml-4'])).toContain('"ml-4"');
  });

  it('has nothing left to write in the registry', () => {
    const context = loadContext(ROOT);
    const left = context.locals.flatMap((local) =>
      checkFolder(local.folder, context)
        .tokens.filter((entry) => {
          if (PHYSICAL[local.folder]?.tokens.includes(entry.token)) return false;
          const [first, ...beside] = rtlTokens(entry.token);
          return first !== entry.token || (beside.length > 0 && entry.start >= 0 && !applyToSourceIsDone(entry));
        })
        .map((entry) => `${entry.file}:${entry.line} ${entry.token}`),
    );
    expect(left).toEqual([]);
  });
});

/** Whether the `rtl:` token a token gains is already in its string. */
function applyToSourceIsDone(entry: Token): boolean {
  const text = readFileSync(join(ROOT, entry.file), 'utf8');
  return applyToSource(text, [{ start: entry.start, token: entry.token }]).changed === 0;
}
