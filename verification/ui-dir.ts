// Where the registry components are, for every rule and script that reads them.
//
// A component is written once, in SOURCE_UI_DIR, with `cn-*` names for its look. `pnpm gen`
// writes one tree per style from it, each with the names replaced by that style's utilities:
// see scripts/style-trees.ts. What reads how a component is written reads SOURCE_UI_DIR. What
// reads utilities reads a tree. The rules of what a style draws, K1, K2 and the conflict search of
// scripts/class-override.ts, read the tree of each style in turn: `treeUiDir(style)` of
// scripts/styles.ts. The specs and what compares with shadcn's nova read UI_DIR, the tree of nova,
// whose class tokens the specs expect. The docs app draws SITE_UI_DIR, the tree of the default style.
export const SOURCE_UI_DIR = 'projects/registry/src/ui';
/** The generated trees, which git ignores: `<TREES_DIR>/ui-sdk-<style>/ui/<component>/`. */
export const TREES_DIR = 'projects/registry/styles';
/** shadcn's name of the base these components are built on. A tree is `<base>-<style>`. */
export const BASE = 'ui-sdk';
/** The style whose tree `@/components/ui/*` names in tsconfig.json, which the specs read. */
export const SPEC_STYLE = 'nova';
/** The components with their utilities written out, in the style the specs read. */
export const UI_DIR = `${TREES_DIR}/${BASE}-${SPEC_STYLE}/ui`;
/** The style the docs app draws: `@/components/ui/*` in projects/docs/tsconfig.app.json. It is DEFAULT_STYLE of scripts/registry-manifest.ts. */
export const SITE_STYLE = 't0';
/** The components as the docs app draws them. */
export const SITE_UI_DIR = `${TREES_DIR}/${BASE}-${SITE_STYLE}/ui`;

/**
 * `read` for a rule that reads the components as they are written. tsconfig.json points
 * `@/components/ui/*` at UI_DIR, and such a rule follows an import of another component to
 * SOURCE_UI_DIR instead, where that component is written.
 */
export const readingSource =
  (read: (path: string) => string | undefined) =>
  (path: string): string | undefined => {
    const text = read(path);
    return path === 'tsconfig.json' && text !== undefined ? text.split(`./${UI_DIR}/`).join(`./${SOURCE_UI_DIR}/`) : text;
  };
