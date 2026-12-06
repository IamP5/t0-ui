// The shapes a component's fragment is written in, and the loader that reads the fragments.
//
// Which registry parts hold text, and what they sit inside, is the only hand-written part of the
// check. It lives in one file per component, model/<name>.ts, so two people adding two components
// never edit the same file. The class strings themselves are read from the component sources by
// source.ts. Part paths are relative to projects/registry/src/ui/.
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import type { ColorToken } from '../../packages/theme/src';

/** Where a root part can be placed. Each sets the surface under the part and the text it inherits. */
export interface Container {
  readonly name: string;
  readonly surface: ColorToken;
  readonly text: ColorToken;
}

export const PAGE: Container = { name: 'page', surface: 'background', text: 'foreground' };
export const CARD: Container = { name: 'card', surface: 'card', text: 'card-foreground' };
export const POPOVER: Container = {
  name: 'popover',
  surface: 'popover',
  text: 'popover-foreground',
};
/** For parts an app can put anywhere: on the page, in a card, or in a dialog, popover or menu. */
export const ANYWHERE = [PAGE, CARD, POPOVER] as const;

/** A layer another part draws between this part and its parent while `when` holds. */
export interface Under {
  /** A state of this part, written as its Tailwind variant, such as `data-selected`. */
  readonly when: string;
  readonly cls: string;
  readonly member: string;
  /** The layer is under the text only for this cva variant of `cls`. */
  readonly only?: string;
}

export interface Part {
  readonly file: string;
  /** The exported class. */
  readonly cls: string;
  /** The property holding the class string. Defaults to `classes`. */
  readonly member?: string;
  readonly under?: readonly Under[];
  /** Parts placed inside this one. They inherit its text color and sit on its background. */
  readonly children?: readonly Part[];
}

export interface Root extends Part {
  readonly on: readonly Container[];
}

export const part = (file: string, cls: string, rest: Omit<Part, 'file' | 'cls'> = {}): Part => ({
  file,
  cls,
  ...rest,
});

/** A member that sets a color but never has text on or in it. */
export interface NoText {
  readonly file: string;
  readonly cls: string;
  readonly member: string;
  readonly why: string;
}

/** A color class written in a decorator's template, on an element that holds no text. */
export interface TemplateNoText {
  readonly file: string;
  readonly cls: string;
  readonly raw: string;
  readonly why: string;
}

/**
 * One break of the real source that the check must catch. `check.ts --prove` replaces `find` with
 * `replace` in a copy of `file` held in memory, reruns the check on that copy, and fails unless the
 * result is `expect`. Nothing on disk changes.
 */
export interface Mutation {
  /** The break in words, such as `CardDescription text at 80% opacity`. */
  readonly name: string;
  /**
   * In a fragment: a file one of its parts names, relative to projects/registry/src/ui/.
   * In ENGINE_MUTATIONS: a file relative to packages/theme/src/.
   */
  readonly file: string;
  /** Text that occurs exactly once in `file`. */
  readonly find: string;
  readonly replace: string;
  /** `NEW`: a pair drops below 4.5:1. `OUT OF STEP`: the check no longer describes the code. */
  readonly expect: 'NEW' | 'OUT OF STEP';
}

/** When someone last read the model against the sources it describes. */
export interface Confirmed {
  /** The fingerprint `check.ts --only <name>` printed at that time. */
  readonly fingerprint: string;
  /** The commit that was checked out at that time. */
  readonly commit: string;
}

/** What model/<name>.ts exports. Only `roots`, `mutations` and `confirmed` are required. */
export interface Fragment {
  /** The file name without `.ts`. By convention the component's folder under ui/. */
  readonly name: string;
  readonly roots: readonly Root[];
  readonly noText: readonly NoText[];
  readonly templateNoText: readonly TemplateNoText[];
  /**
   * States of one part that never hold together, each written as its Tailwind variants. The check
   * tries every combination of the variants it finds, so list a combination here when it reports a
   * pair that no real state produces. Say why in a comment beside the entry. It applies to the
   * parts under this fragment's roots only.
   */
  readonly impossible: readonly (readonly string[])[];
  readonly mutations: readonly Mutation[];
  readonly confirmed: Confirmed;
}

const HERE = dirname(fileURLToPath(import.meta.url));
export const MODEL_DIR = join(HERE, 'model');
export const FINDINGS_DIR = join(HERE, 'findings');

/** Every model/<name>.ts, in name order. Throws on a fragment that is not shaped like one. */
export async function loadFragments(): Promise<Fragment[]> {
  const fragments: Fragment[] = [];
  for (const entry of readdirSync(MODEL_DIR).sort()) {
    if (!entry.endsWith('.ts')) continue;
    const name = entry.slice(0, -'.ts'.length);
    const at = `verification/text-contrast/model/${entry}`;
    const exported: Record<string, unknown> = await import(
      pathToFileURL(join(MODEL_DIR, entry)).href
    );
    const list = <T>(key: string, required: boolean): readonly T[] => {
      const value = exported[key];
      if (value === undefined && !required) return [];
      if (!Array.isArray(value)) throw new Error(`${at} must export an array named ${key}.`);
      return value as readonly T[];
    };
    const confirmed = exported['confirmed'] as Partial<Confirmed> | undefined;
    if (typeof confirmed?.fingerprint !== 'string' || typeof confirmed.commit !== 'string')
      throw new Error(`${at} must export confirmed = { fingerprint, commit }.`);
    fragments.push({
      name,
      roots: list<Root>('roots', true),
      noText: list<NoText>('noText', false),
      templateNoText: list<TemplateNoText>('templateNoText', false),
      impossible: list<readonly string[]>('impossible', false),
      mutations: list<Mutation>('mutations', true),
      confirmed: { fingerprint: confirmed.fingerprint, commit: confirmed.commit },
    });
  }
  return fragments;
}

// ---- The theme engine --------------------------------------------------------------------

/** The files under packages/theme/src/ and projects/registry/src/lib/ every fragment depends on. */
export const ENGINE_FILES = [
  'packages/theme/src/theme/compile.ts',
  'packages/theme/src/theme/contrast.ts',
  'packages/theme/src/theme/palette-data.ts',
  'packages/theme/src/theme/preset.ts',
  'projects/registry/src/lib/utils.ts',
] as const;

export const ENGINE_CONFIRMED: Confirmed = { fingerprint: '26c585eb4b62', commit: '0ad40d3' };

/** Breaks of the palette guard. They belong to no component, so `--prove` runs the whole check. */
export const ENGINE_MUTATIONS: readonly Mutation[] = [
  {
    name: 'MIN_TEXT_CONTRAST lowered from 4.5 to 3',
    file: 'theme/contrast.ts',
    find: 'export const MIN_TEXT_CONTRAST = 4.5;',
    replace: 'export const MIN_TEXT_CONTRAST = 3;',
    expect: 'NEW',
  },
  {
    name: 'the three muted-foreground pairs removed from CONTRAST_PAIRS',
    file: 'theme/contrast.ts',
    find: `  ['muted-foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
`,
    replace: '',
    expect: 'NEW',
  },
];
