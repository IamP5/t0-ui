// The eight styles of the registry, as shadcn has them: where their files are, how a style file
// is read, and how shadcn's file becomes t0's. scripts/gen-styles.ts writes the files,
// scripts/style-transform.ts inlines them into the components, scripts/gen-style-trees.ts writes
// one tree of components per style.
import postcss from 'postcss';

import { housed } from '../verification/class-fidelity/compare';
import { BASE, DOCS_STYLE as DOCS_STYLE_NAME, SOURCE_UI_DIR, TREES_DIR, UI_DIR } from '../verification/ui-dir';

export { BASE, SOURCE_UI_DIR, TREES_DIR, UI_DIR };

/** shadcn's styles, in the order of its registry/styles.tsx. */
export const STYLES = ['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'rhea', 'sera'] as const;
export type StyleName = (typeof STYLES)[number];
export const isStyle = (name: string): name is StyleName => (STYLES as readonly string[]).includes(name);

/** The checked-in style files, `style-<name>.css`. */
export const STYLE_CSS_DIR = 'projects/registry/src/styles';
export const styleCssPath = (style: StyleName) => `${STYLE_CSS_DIR}/style-${style}.css`;
export const treeUiDir = (style: StyleName) => `${TREES_DIR}/${BASE}-${style}/ui`;

/**
 * The style whose tree `@/components/ui/*` names in tsconfig.json: what the docs app, the blocks,
 * the examples, the registry tests and the rules that read utilities see.
 */
export const DOCS_STYLE: StyleName = DOCS_STYLE_NAME;

export const PATCHES_PATH = 'projects/registry/style-patches.json';
export const REPORT_PATH = 'projects/registry/style-report.json';

export const NAME = /^cn-[a-z0-9-]+$/;
const split = (text: string) => text.split(/\s+/).filter(Boolean);

/**
 * `cn-*` name to the tokens of its rules, as `createStyleMap` of shadcn/utils reads a style file:
 * a rule belongs to the last `cn-*` class of each of its selectors, whatever else the selector
 * says, and a second rule of one name puts its tokens before the first's. So vega's
 * `.cn-card-content:has(> [data-slot=questionnaire-choices])` gives its tokens to every
 * `cn-card-content`, as it does in the files shadcn builds from it.
 */
export function createStyleMap(css: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  postcss.parse(css).walkRules((rule) => {
    const applied = (rule.nodes ?? []).flatMap((node) => (node.type === 'atrule' && node.name === 'apply' ? split(node.params) : []));
    if (applied.length === 0) return;
    for (const selector of rule.selectors ?? []) {
      const name = [...selector.matchAll(/\.(cn-[\w-]+)/g)].at(-1)?.[1];
      if (name !== undefined) map.set(name, [...applied, ...(map.get(name) ?? [])]);
    }
  });
  return map;
}

/** One difference of t0's look from shadcn's, in the rule of one name. */
export interface Patch {
  readonly name: string;
  /** Tokens of shadcn's rule, after the house table, that t0's rule does not have. */
  readonly remove: readonly string[];
  /** Tokens t0's rule has in their place. */
  readonly add: readonly string[];
  readonly why: string;
}

export interface PatchFile {
  readonly about: string;
  readonly patches: readonly Patch[];
}

/** A patch that left a rule as it was, and why. */
export interface Unapplied {
  readonly name: string;
  readonly remove: readonly string[];
  readonly add: readonly string[];
  readonly why: string;
  /** What the style's rule lacks. */
  readonly because: string;
}

/**
 * shadcn's `@apply` list of one rule as t0 writes it: the house table of
 * verification/class-fidelity/house.ts on every token, with the rule's own tokens as the part.
 */
export const housedRule = (tokens: readonly string[]): string[] => housed(tokens, {}, new Set());

/**
 * Applies the patches of one name to its housed tokens. A patch is written against nova. One that
 * only removes takes out each of its tokens the rule has. One that puts tokens in place of others
 * applies only when the rule has every token it removes: the replacement was judged for those
 * tokens, and for nothing else.
 */
export function patched(name: string, tokens: readonly string[], patches: readonly Patch[], unapplied: Unapplied[]): string[] {
  let result = [...tokens];
  for (const patch of patches) {
    if (patch.name !== name) continue;
    const missing = patch.remove.filter((token) => !result.includes(token));
    if (patch.add.length > 0 && missing.length > 0) {
      unapplied.push({ ...patch, because: `the rule has no ${missing.join(' ')}` });
      continue;
    }
    if (patch.remove.length > 0 && missing.length === patch.remove.length) {
      unapplied.push({ ...patch, because: `the rule has no ${missing.join(' ')}` });
      continue;
    }
    const at = Math.min(...patch.remove.map((token) => result.indexOf(token)).filter((index) => index >= 0), result.length);
    const fresh = patch.add.filter((token) => !result.includes(token));
    result = [...result.slice(0, at).filter((token) => !patch.remove.includes(token)), ...fresh, ...result.slice(at).filter((token) => !patch.remove.includes(token))];
  }
  return result;
}
