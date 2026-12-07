// Diffs the generated typeset stylesheet against shadcn's typeset.css, declaration by declaration.
//   pnpm exec tsx packages/theme/src/typeset/compare.ts [path/to/upstream/typeset.css]
// With no path it reads shadcn-typeset.css, the copy of shadcn-ui/ui apps/v4 at e4734c7c.
// Exits 1 when a difference is not a named entry of KEPT, or a KEPT entry matches nothing.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { TYPESET_PRESETS, typesetToCss } from './typeset';

/** One declaration with every selector and at-rule above it: `.typeset * | &:where(p) { margin-block-end: 0 }`. */
export type Declaration = string;

export interface KeptDifference {
  readonly name: string;
  readonly reason: string;
  readonly side: 'ours' | 'upstream';
  readonly matches: (declaration: Declaration) => boolean;
}

/**
 * Every difference t0 keeps on purpose. A selector-wide one (the :where wrap) is undone by
 * `unwrapWhere` before the diff, so it is named here and in OUR_SELECTOR_CHANGES, not per line.
 */
export const KEPT: readonly KeptDifference[] = [
  {
    name: 'measure',
    reason:
      'The /typeset customizer offers a measure, which typesetToCss sets as --typeset-measure. Unset, the value is none, so prose with no measure, the docs included, draws as upstream.',
    side: 'ours',
    matches: (d) => d === '.typeset { max-inline-size: var(--typeset-measure, none) }',
  },
  {
    name: 'preset classes',
    reason:
      'typesetToCss appends one .typeset-<name> class per TYPESET_PRESETS entry for the registry item and the customizer. Each only sets variables, and the docs body uses bare .typeset.',
    side: 'ours',
    matches: (d) => /^\.typeset-[a-z][a-z0-9-]* \{ --typeset-/.test(d),
  },
];

/** Selector-wide changes applied to our side before the diff. */
export const OUR_SELECTOR_CHANGES = [
  {
    name: 'zero specificity',
    reason:
      'Each top-level selector is wrapped in one :where(), so a component class in the same cascade layer wins over prose styles. Matching is unchanged. In the docs, the only same-layer rules that touch prose are `.typeset a[data-slot]`, which typeset already skips, and `.steps`, whose rules are !important.',
  },
] as const;

const clean = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s*,\s*/g, ', ')
    .trim();

/** Splits at commas outside parentheses. */
function splitList(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ',' && depth === 0) {
      parts.push(list.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(list.slice(start));
  return parts.map((p) => p.trim());
}

/** `:where(X)` → `X` when the :where spans the whole selector. Anything else is returned as is. */
function unwrapWhere(selector: string): string {
  if (!selector.startsWith(':where(')) return selector;
  let depth = 0;
  for (let i = ':where'.length; i < selector.length; i++) {
    if (selector[i] === '(') depth++;
    else if (selector[i] === ')' && --depth === 0)
      return i === selector.length - 1 ? selector.slice(':where('.length, -1) : selector;
  }
  return selector;
}

interface Block {
  readonly path: readonly string[];
  readonly declarations: string[];
}

/** Flattens nested CSS into its rule paths (in source order) and their declarations. */
export function parse(css: string, topLevel: (selector: string) => string = (s) => s): Block[] {
  const blocks: Block[] = [];
  const stack: Block[] = [];
  let buffer = '';
  for (const c of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (c === '{') {
      let prelude = clean(buffer);
      const atLayer = /^@layer\b/.test(prelude);
      const inRule = stack.filter((b) => b.path.length > 0).length > 0;
      if (!prelude.startsWith('@') && !inRule)
        prelude = splitList(prelude).map(topLevel).join(', ');
      const parent = stack.at(-1)?.path ?? [];
      // @layer adds no path element: both files put everything in `components`.
      const block = { path: atLayer ? parent : [...parent, prelude], declarations: [] };
      stack.push(block);
      blocks.push(block);
      buffer = '';
    } else if (c === ';' || c === '}') {
      const text = clean(buffer);
      if (text) stack.at(-1)?.declarations.push(text);
      buffer = '';
      if (c === '}') stack.pop();
    } else buffer += c;
  }
  return blocks.filter((b) => b.path.length > 0);
}

export function declarations(blocks: readonly Block[]): Declaration[] {
  return blocks.flatMap((b) =>
    b.declarations.map((d) => {
      const colon = d.indexOf(':');
      return `${b.path.join(' | ')} { ${d.slice(0, colon).trim()}: ${d.slice(colon + 1).trim()} }`;
    }),
  );
}

export interface TypesetDiff {
  /** Differences no KEPT entry names. Must be empty. */
  readonly unexplained: { readonly side: 'ours' | 'upstream'; readonly declaration: Declaration }[];
  /** Declarations each KEPT entry covered. An entry that covers nothing is stale. */
  readonly kept: ReadonlyMap<string, Declaration[]>;
  /** Rule paths both sides share, in each side's order. They must be equal. */
  readonly order: { readonly ours: string[]; readonly upstream: string[] };
}

export function compareTypeset(ours: string, upstream: string): TypesetDiff {
  const ourBlocks = parse(ours, unwrapWhere);
  const upBlocks = parse(upstream);
  const ourDecls = declarations(ourBlocks);
  const upDecls = declarations(upBlocks);
  const upSet = new Set(upDecls);
  const ourSet = new Set(ourDecls);

  const kept = new Map(KEPT.map((k) => [k.name, [] as Declaration[]]));
  const unexplained: TypesetDiff['unexplained'] = [];
  const sides = [
    ['ours', ourDecls.filter((d) => !upSet.has(d))],
    ['upstream', upDecls.filter((d) => !ourSet.has(d))],
  ] as const;
  for (const [side, only] of sides)
    for (const declaration of only) {
      const entry = KEPT.find((k) => k.side === side && k.matches(declaration));
      if (entry) kept.get(entry.name)!.push(declaration);
      else unexplained.push({ side, declaration });
    }

  const paths = (blocks: Block[]) => [...new Set(blocks.map((b) => b.path.join(' | ')))];
  const ourPaths = paths(ourBlocks);
  const upPaths = paths(upBlocks);
  return {
    unexplained,
    kept,
    order: {
      ours: ourPaths.filter((p) => upPaths.includes(p)),
      upstream: upPaths.filter((p) => ourPaths.includes(p)),
    },
  };
}

export const SHADCN_TYPESET_PATH = fileURLToPath(new URL('./shadcn-typeset.css', import.meta.url));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const upstreamPath = process.argv[2] ?? SHADCN_TYPESET_PATH;
  const diff = compareTypeset(typesetToCss(TYPESET_PRESETS), readFileSync(upstreamPath, 'utf8'));
  console.log(`typeset.css against ${upstreamPath}\n`);
  for (const change of OUR_SELECTOR_CHANGES) console.log(`KEPT ${change.name}: ${change.reason}\n`);
  let failed = false;
  for (const k of KEPT) {
    const hits = diff.kept.get(k.name)!;
    console.log(`KEPT ${k.name} (${hits.length} declaration(s) only in ${k.side}): ${k.reason}`);
    for (const d of hits) console.log(`  ${d}`);
    if (hits.length === 0) {
      console.log('  STALE: this entry matches nothing. Delete it.');
      failed = true;
    }
    console.log();
  }
  for (const { side, declaration } of diff.unexplained) {
    console.log(`DIFFERS only in ${side}: ${declaration}`);
    failed = true;
  }
  const outOfOrder = diff.order.ours.findIndex((p, i) => p !== diff.order.upstream[i]);
  if (outOfOrder !== -1) {
    console.log(`ORDER differs at rule ${outOfOrder}: ours ${diff.order.ours[outOfOrder]}, upstream ${diff.order.upstream[outOfOrder]}`);
    failed = true;
  }
  console.log(failed ? 'FAIL' : 'PASS: every difference is a named KEPT entry.');
  process.exitCode = failed ? 1 : 0;
}
