// Loads a real stylesheet of this repo into Tailwind's own design system, the same code the build
// runs, and answers one question: does this class token produce CSS.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import postcss from 'postcss';
import { __unstable__loadDesignSystem } from 'tailwindcss';

import { MENU_TARGET_CLASS, MENU_TRANSLUCENT_CLASS } from '../../packages/theme/src/theme/compile';

export interface Sheet {
  /** What was loaded, for the pass line. */
  readonly describe: string;
  /** `utility`: Tailwind compiles it. `selector`: a loaded stylesheet has a rule for `.token`. `marker`: `group`, `peer` or a hook of the menu color. */
  kind(token: string): 'utility' | 'selector' | 'marker' | undefined;
  /** The CSS Tailwind compiles the token to, `undefined` when it compiles to none. */
  css(token: string): string | undefined;
  /** Whether Tailwind writes the rule of `later` after the rule of `earlier` in the stylesheet. */
  after(later: string, earlier: string): boolean;
}

// `group` and `peer` produce no CSS by design. Tailwind documents them as the hooks that the
// `group-*:` and `peer-*:` variants select on. The two hooks of the menu color produce none either
// under the default theme, which these stylesheets hold: the stylesheet of a theme with an inverted
// or a translucent menu selects on them (`themeToCss` of packages/theme/src/theme/compile.ts).
const MARKER = new RegExp(`^(?:(?:group|peer)(?:/[\\w-]+)?|${MENU_TARGET_CLASS}|${MENU_TRANSLUCENT_CLASS})$`);

async function load(root: string, entry: string, css: string, describe: string): Promise<Sheet> {
  const require = createRequire(join(root, 'package.json'));
  const selectors = new Set<string>();
  const design = await __unstable__loadDesignSystem(css, {
    base: dirname(entry),
    loadStylesheet: async (id, base) => {
      const path =
        id === 'tailwindcss'
          ? require.resolve('tailwindcss/index.css')
          : id.startsWith('.')
            ? resolve(base, id)
            : require.resolve(id);
      const content = readFileSync(path, 'utf8');
      if (id !== 'tailwindcss') {
        postcss.parse(content).walkRules((rule) => {
          for (const match of rule.selector.matchAll(/\.(-?[_a-zA-Z](?:[\w-]|\\.)*)/g))
            selectors.add(match[1]!.replaceAll('\\', ''));
        });
      }
      return { path, base: dirname(path), content };
    },
    loadModule: async (id) => {
      throw new Error(`${relative(root, entry)} loads the module ${id}, which this check does not run.`);
    },
  });
  const known = new Map<string, ReturnType<Sheet['kind']>>();
  return {
    describe,
    css: (token) => design.candidatesToCss([token])[0] ?? undefined,
    after: (later, earlier) => {
      const order = new Map(design.getClassOrder([later, earlier]));
      return (order.get(later) ?? 0n) > (order.get(earlier) ?? 0n);
    },
    kind(token) {
      if (!known.has(token)) {
        known.set(
          token,
          MARKER.test(token)
            ? 'marker'
            : design.candidatesToCss([token])[0] !== null
              ? 'utility'
              : selectors.has(token)
                ? 'selector'
                : undefined,
        );
      }
      return known.get(token);
    },
  };
}

const STYLES = 'projects/registry/src/styles';
// content.css and not styles.css: it holds every rule a page of the docs app draws with, typeset among them.
const DOCS = 'projects/docs/src/content.css';
const version = (root: string) =>
  (JSON.parse(readFileSync(join(root, 'node_modules/tailwindcss/package.json'), 'utf8')) as { version: string })
    .version;

/** What an app gets from the registry: Tailwind plus the three stylesheets the registry ships. */
export function registrySheet(root: string): Promise<Sheet> {
  const files = ['theme.css', 'motion.css', 'typeset.css'];
  const css = ['@import "tailwindcss";', ...files.map((file) => `@import "./${file}";`)].join('\n');
  return load(
    root,
    join(root, STYLES, 'index.css'),
    css,
    `tailwindcss ${version(root)} with ${files.map((file) => `${STYLES}/${file}`).join(', ')}`,
  );
}

/** What the docs app builds: the stylesheet of its pages, which imports the registry's. */
export function docsSheet(root: string): Promise<Sheet> {
  const entry = join(root, DOCS);
  return load(root, entry, readFileSync(entry, 'utf8'), `tailwindcss ${version(root)} with ${DOCS}`);
}

export const sheetFor = (path: string): 'registry' | 'docs' =>
  path.startsWith('projects/registry/') ? 'registry' : 'docs';
