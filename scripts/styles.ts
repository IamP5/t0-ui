// The styles of the registry, t0's own and shadcn's eight: where their files are, how a style file
// is read, and how shadcn's file becomes t0's. scripts/gen-styles.ts writes the files,
// scripts/style-transform.ts inlines them into the components, scripts/gen-style-trees.ts writes
// one tree of components per style.
import postcss from 'postcss';

import { housed } from '../verification/class-fidelity/compare';
import { BASE, SPEC_STYLE as SPEC_STYLE_NAME, SOURCE_UI_DIR, TREES_DIR, UI_DIR } from '../verification/ui-dir';
import { SHADCN_STYLES } from './style-patches';

export { BASE, SHADCN_STYLES, SOURCE_UI_DIR, TREES_DIR, UI_DIR };

/** A style shadcn has. scripts/gen-styles.ts and scripts/style-additions.ts write its file. */
export type ShadcnStyle = (typeof SHADCN_STYLES)[number];

/** A style t0 designs itself. A person writes its file, and no script changes it. */
export const OWN_STYLES = ['t0'] as const;

/** Every style the registry ships: t0's own, then shadcn's in the order of its registry/styles.tsx. */
export const STYLES = [...OWN_STYLES, ...SHADCN_STYLES] as const;
export type StyleName = (typeof STYLES)[number];
export const isStyle = (name: string): name is StyleName => (STYLES as readonly string[]).includes(name);

/** The checked-in style files, `style-<name>.css`. */
export const STYLE_CSS_DIR = 'projects/registry/src/styles';
export const styleCssPath = (style: StyleName) => `${STYLE_CSS_DIR}/style-${style}.css`;
export const treeUiDir = (style: StyleName) => `${TREES_DIR}/${BASE}-${style}/ui`;

/**
 * The style whose tree `@/components/ui/*` names in tsconfig.json: what the specs, the registry
 * tests and the rules that read utilities see. The docs app draws SITE_STYLE of verification/ui-dir.ts.
 */
export const SPEC_STYLE: StyleName = SPEC_STYLE_NAME;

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

/**
 * shadcn's `@apply` list of one rule as t0 writes it: the house table of
 * verification/class-fidelity/house.ts on every token, with the rule's own tokens as the part.
 */
export const housedRule = (tokens: readonly string[]): string[] => housed(tokens, {}, new Set());
