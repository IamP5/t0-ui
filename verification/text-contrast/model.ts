// The shapes a component's fragment is written in, and the loader that reads the fragments.
//
// Which registry parts hold text, and what they sit inside, is the only hand-written part of the
// check. It lives in one file per component, model/<name>.ts, so two people adding two components
// never edit the same file. The class strings themselves are read from the component sources by
// source.ts. Part paths are relative to projects/registry/src/ui/.
import { UI_DIR } from '../ui-dir';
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
  /**
   * The part's `data-slot`, for a part whose host does not set it because a ui-sdk primitive
   * does. The check needs it to decide an `in-data-[slot=…]:` class on a part inside this one.
   * Take it from the component's K3 rule, which asserts it on the rendered element.
   */
  readonly slot?: string;
  /**
   * The element the part is rendered on, such as `button` or `a`. A part needs it where the part
   * above writes a background for its children by element, as `*:[button]:bg-background` does:
   * the check hands that class to the children with this element and to no other. One class used
   * on two elements, such as a Button on `<button>` and on `<a>`, is listed once for each.
   */
  readonly element?: string;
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
   * In a fragment: a file one of its parts names, relative to the components the check reads:
   * UI_DIR of verification/ui-dir.ts, where each `cn-*` name is the utilities of the nova style.
   * In ENGINE_MUTATIONS: a file relative to packages/theme/src/.
   */
  readonly file: string;
  /** Text that occurs exactly once in `file`. */
  readonly find: string;
  readonly replace: string;
  /**
   * `NEW`: a pair drops below 4.5:1. `OUT OF STEP`: the check no longer describes the code.
   * `READ`: the check measures or accepts more than before, and finds nothing below 4.5:1. It
   * shows that a form the reader follows adds no pair the browser never draws.
   */
  readonly expect: 'NEW' | 'OUT OF STEP' | 'READ';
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

export const ENGINE_CONFIRMED: Confirmed = { fingerprint: 'c1ccae89d249', commit: '55511186' };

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

// ---- The reader --------------------------------------------------------------------------

/**
 * One way of writing a class that the reader in source.ts and check.ts must either read or
 * refuse. `--prove` rewrites a copy of a real component to use it and runs the whole check.
 */
export interface ReaderMutation extends Mutation {
  /** Source text added at the end of `file`, such as the const the replaced text names. */
  readonly declare?: string;
  /** Files that exist for this case only: path from the repo root to source text. */
  readonly files?: Readonly<Record<string, string>>;
  /**
   * Roots that stand in for those of the fragment named after the folder of `file`, for this
   * case only: a nesting or an `element` that no fragment lists. The case is compared with a
   * run that has the same roots and the unbroken source.
   */
  readonly roots?: readonly Root[];
  /**
   * Text that some pair of the broken copy must hold, as `where | text | on | mode`. Only the
   * pairs of the case's own tree count: those of the fragment named after the folder of `file`,
   * whose roots are `roots` when the case has them. See `pairsNamed`.
   */
  readonly measures?: readonly string[];
  /** Text that no pair of the case's own tree may hold: a pair the browser never draws there. */
  readonly never?: readonly string[];
}

/** The fragment whose tree a reader case rewrites: the folder of its `file`. */
export const caseOwner = (mutation: Pick<Mutation, 'file'>) => mutation.file.split('/')[0]!;

/** A measured pair, as far as a reader case names it. */
export interface NamedPair {
  /** The fragment whose root reaches the pair. */
  readonly owner: string;
  readonly where: string;
  readonly text: string;
  readonly on: string;
  readonly mode: string;
}

/**
 * Which of the pairs a reader case names its own tree lacks, or has and must not have. Undefined
 * when it has each of `measures` and none of `never`.
 *
 * Only the pairs of the case's own fragment are looked at. Another fragment can place the same
 * part elsewhere, where a pair in `never` is one the browser does draw: a Button in the header
 * of a code block keeps the `bg-primary` that a Button in the case's Alert must lose. A pair of
 * another fragment can also not stand in for one in `measures`.
 */
export function pairsNamed(
  mutation: Pick<ReaderMutation, 'file' | 'measures' | 'never'>,
  pairs: readonly NamedPair[],
): string | undefined {
  const owner = caseOwner(mutation);
  const ids = pairs
    .filter((pair) => pair.owner === owner)
    .map((pair) => `${pair.where} | ${pair.text} | ${pair.on} | ${pair.mode}`);
  const missing = (mutation.measures ?? []).filter((text) => !ids.some((id) => id.includes(text)));
  const drawn = (mutation.never ?? []).filter((text) => ids.some((id) => id.includes(text)));
  if (missing.length + drawn.length === 0) return undefined;
  return [
    ...missing.map((text) => `it does not measure "${text}"`),
    ...drawn.map((text) => `it measures "${text}", which the browser never draws`),
  ].join(', and ');
}

const KBD = 'kbd/kbd.ts';
/** `text-muted` on the `bg-muted` of a Kbd is near 1:1, so a form that is read gives `NEW`. */
const FAILS = 'text-muted';

/** Adds `use` to the classes of Kbd, with `declare` at the end of the file. */
const kbdReads = (
  name: string,
  declare: string,
  expect: Mutation['expect'],
  rest: { readonly use?: string; readonly files?: ReaderMutation['files'] } = {},
): ReaderMutation => ({
  name,
  file: KBD,
  find: '      this.userClass(),\n    ),',
  replace: `      ${rest.use ?? 'probe'},\n      this.userClass(),\n    ),`,
  declare,
  files: rest.files,
  expect,
});

/**
 * The classes shadcn's calendar writes on a day cell, as `CalendarDay` in calendar/calendar.ts
 * has them. At each end of a range the cell is `bg-muted`, and a strip on its `::after` draws the
 * same color over the inner edge, so the band meets the next day with no rounded gap.
 */
export const CALENDAR_DAY = [
  'group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center outline-none select-none',
  'data-today:rounded-(--cell-radius) data-today:bg-muted data-today:text-foreground data-today:data-[selected]:rounded-none',
  'data-range-start:isolate data-range-start:z-0 data-range-start:rounded-l-(--cell-radius) data-range-start:bg-muted data-range-start:after:absolute data-range-start:after:inset-y-0 data-range-start:after:right-0 data-range-start:after:w-4 data-range-start:after:bg-muted',
  'data-range-middle:rounded-none',
  'data-range-end:isolate data-range-end:z-0 data-range-end:rounded-r-(--cell-radius) data-range-end:bg-muted data-range-end:after:absolute data-range-end:after:inset-y-0 data-range-end:after:left-0 data-range-end:after:w-4 data-range-end:after:bg-muted',
  'data-outside:text-muted-foreground',
].join(' ');

/**
 * The classes shadcn's chart writes on the swatch of a series in its tooltip, as
 * `ChartTooltipContent.indicatorClasses` in chart/chart.ts has them. The chart sets `--color-bg`
 * at run time from the color of the series.
 */
export const CHART_INDICATOR = 'shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)';

/** Writes `classes` on TableCaption, a part with one text color, no background and no state. */
export const captionReads = (name: string, classes: string, expect: Mutation['expect']): ReaderMutation => ({
  name,
  file: 'table/table.ts',
  find: "override('text-muted-foreground mt-4 text-sm', this.userClass())",
  replace: `override('mt-4 text-sm ${classes}', this.userClass())`,
  expect,
});

/** Replaces the class the destructive Alert writes for its description with `cls`. */
const alertChild = (name: string, cls: string, expect: Mutation['expect']): ReaderMutation => ({
  name,
  file: 'alert/alert.ts',
  find: '*:data-[slot=alert-description]:text-destructive/90',
  replace: cls,
  expect,
});

const BUTTON_STYLE = part('button/button.ts', 'ButtonStyle');
/**
 * The roots of model/alert.ts, with a Button on `<button>` and one on `<a>` in the action in
 * place of its one Button. `button` goes on each of the two and `action` on the action.
 */
const alertWith = (
  button: Pick<Part, 'slot'> = {},
  action: Pick<Part, 'element'> = {},
): readonly Root[] => [
  {
    ...part('alert/alert.ts', 'Alert', {
      children: [
        part('alert/alert.ts', 'AlertTitle'),
        part('alert/alert.ts', 'AlertDescription'),
        part('alert/alert.ts', 'AlertAction', {
          ...action,
          children: [
            { ...BUTTON_STYLE, element: 'button', ...button },
            { ...BUTTON_STYLE, element: 'a', ...button },
          ],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];
const ON_BUTTON = 'button/button.ts ButtonStyle <button>';
const ON_LINK = 'button/button.ts ButtonStyle <a>';

/** Adds `classes` to AlertAction, the part that holds the buttons of an Alert. */
const actionWrites = (
  name: string,
  classes: string,
  expect: Mutation['expect'],
  rest: Pick<ReaderMutation, 'roots' | 'measures' | 'never'> = {},
): ReaderMutation => ({
  name,
  file: 'alert/alert.ts',
  find: "override('absolute top-2 end-2', this.userClass())",
  replace: `override('absolute top-2 end-2 ${classes}', this.userClass())`,
  expect,
  ...rest,
});

export const READER_MUTATIONS: readonly ReaderMutation[] = [
  // Forms the reader follows. The class is measured, so the pair shows up as NEW.
  kbdReads('a top-level const built by cn()', `const probe = cn('${FAILS}');`, 'NEW'),
  kbdReads(
    'a top-level const that is a ternary',
    `const probe = Math.random() > 0.5 ? '${FAILS}' : 'text-foreground';`,
    'NEW',
  ),
  kbdReads('a top-level const written `as const`', `const probe = '${FAILS}' as const;`, 'NEW'),
  kbdReads(
    'a top-level const that names another const',
    `const inner = '${FAILS}';\nconst probe = cn(inner);`,
    'NEW',
  ),
  kbdReads('a class behind &&', '', 'NEW', { use: `this.userClass() && '${FAILS}'` }),
  // `text-sm/relaxed` is a font size with a line height. It must not stop the check, and the
  // color with an opacity beside it must still be read.
  kbdReads('a color with an opacity beside a font size with a line height', '', 'NEW', {
    use: `'text-sm/relaxed text-[13px]/6 ${FAILS}/70'`,
  }),
  kbdReads(
    'a const imported by a relative path',
    `import { probe } from './probe-styles';`,
    'NEW',
    {
      files: { [`${UI_DIR}/kbd/probe-styles.ts`]: `export const probe = '${FAILS}';` },
    },
  ),
  kbdReads(
    'a const imported under another name',
    `import { tone as probe } from '@/components/ui/kbd/probe-styles';`,
    'NEW',
    {
      files: { [`${UI_DIR}/kbd/probe-styles.ts`]: `export const tone = '${FAILS}';` },
    },
  ),
  kbdReads('a const imported from lib', `import { probe } from '@/lib/probe-styles';`, 'NEW', {
    files: { 'projects/registry/src/lib/probe-styles.ts': `export const probe = '${FAILS}';` },
  }),

  // Forms the reader does not follow. Each must stop the check and never pass unread.
  kbdReads(
    'a top-level template literal with a substitution',
    `const pad = 'px-1';\nconst probe = \`${FAILS} \${pad}\`;`,
    'OUT OF STEP',
  ),
  kbdReads(
    'a top-level array joined into a string',
    `const probe = ['${FAILS}', 'px-1'].join(' ');`,
    'OUT OF STEP',
  ),
  kbdReads(
    'a top-level string concatenation',
    `const probe = '${FAILS} ' + 'px-1';`,
    'OUT OF STEP',
  ),
  kbdReads(
    'a variants object indexed by a value',
    `const tone: 'a' | 'b' = 'a';\nconst probe = { a: '${FAILS}', b: 'text-foreground' };`,
    'OUT OF STEP',
    { use: 'probe[tone]' },
  ),
  kbdReads(
    'a property of a top-level object',
    `const probe = { root: '${FAILS}' };`,
    'OUT OF STEP',
    { use: 'probe.root' },
  ),
  kbdReads(
    'a helper function that returns the class',
    `function probe() {\n  return '${FAILS}';\n}`,
    'OUT OF STEP',
    { use: 'probe()' },
  ),
  kbdReads(
    'a helper function imported from lib',
    `import { probe } from '@/lib/probe-styles';`,
    'OUT OF STEP',
    {
      use: 'probe()',
      files: {
        'projects/registry/src/lib/probe-styles.ts': `export function probe() {\n  return '${FAILS}';\n}`,
      },
    },
  ),
  kbdReads(
    'a cva call with an array as its base',
    `const probe = cva(['${FAILS}', 'px-1']);`,
    'OUT OF STEP',
    { use: 'probe()' },
  ),
  kbdReads(
    'a cva call with the class in compoundVariants',
    `const probe = cva('px-1', {\n  variants: { tone: { a: 'px-1', b: 'px-2' } },\n  compoundVariants: [{ tone: 'a', class: '${FAILS}' }],\n});`,
    'OUT OF STEP',
    { use: `probe({ tone: 'a' })` },
  ),
  {
    name: 'a getter that returns the class',
    file: KBD,
    find: '  protected readonly classes = computed(() =>\n    override(\n',
    replace: `  protected get tone() {\n    return '${FAILS}';\n  }\n\n  protected readonly classes = computed(() =>\n    override(\n      this.tone,\n`,
    expect: 'OUT OF STEP',
  },

  // `in-data-[slot=…]:` is decided by the parts above, and a class no root turns on is reported.
  {
    name: 'an in-data-[slot] class that no root places inside that slot',
    file: KBD,
    find: 'in-data-[slot=tooltip-content]:text-background ',
    replace: 'in-data-[slot=menu-content]:text-background ',
    expect: 'OUT OF STEP',
  },
  {
    name: 'a host data-slot that differs from the slot a fragment gives the part',
    file: 'tooltip/tooltip.ts',
    find: `  host: { '[attr.align]': 'null', '[class]': 'classes()' },\n  template:`,
    replace: `  host: { 'data-slot': 'tip', '[attr.align]': 'null', '[class]': 'classes()' },\n  template:`,
    expect: 'OUT OF STEP',
  },

  // A background on `::before` or `::after`. A hairline that is a flex item of the part sits
  // beside the text and is accepted, so the text color beside it is still measured. Anything
  // that can lie under the text, or that the classes do not decide, stops the check.
  kbdReads('a background on a ::before hairline that is a flex item of the part', '', 'NEW', {
    use: `'before:h-px before:flex-1 before:bg-border ${FAILS}'`,
  }),
  kbdReads('a translucent background on a ::before that covers the part', '', 'OUT OF STEP', {
    use: `'relative before:absolute before:inset-0 before:bg-border'`,
  }),
  kbdReads('a ::after hairline that a negative margin pulls over the text', '', 'OUT OF STEP', {
    use: `'after:-ml-4 after:h-px after:flex-1 after:bg-border'`,
  }),
  kbdReads('a background on a ::before that is not one pixel thick', '', 'OUT OF STEP', {
    use: `'before:h-4 before:flex-1 before:bg-border'`,
  }),
  // An opaque surface that is `absolute` inside a positioned part is one more layer the text of
  // the part may lie on, in the states where it paints. The text is measured on it.
  captionReads(
    'the strip a calendar day draws on its ::after, in the color of the day',
    `text-foreground ${CALENDAR_DAY}`,
    'READ',
  ),
  captionReads(
    'an opaque ::after surface in a color the part does not have, too close to the text',
    'relative text-muted-foreground after:absolute after:inset-0 after:bg-muted-foreground',
    'NEW',
  ),
  captionReads(
    'a ::after surface on a part that is not positioned',
    'text-muted-foreground after:absolute after:inset-0 after:bg-muted',
    'OUT OF STEP',
  ),
  captionReads(
    'a ::after surface that an opacity lets the text under it show through',
    'relative text-muted-foreground after:absolute after:inset-0 after:bg-muted after:opacity-50',
    'OUT OF STEP',
  ),
  // A background from a CSS variable the theme does not define, as the swatch in a chart tooltip
  // has it, is a color the check cannot know. On a part that can hold text it stops the check.
  captionReads(
    'a background from a variable the theme does not define, on a part that holds text',
    `text-muted-foreground ${CHART_INDICATOR}`,
    'OUT OF STEP',
  ),
  captionReads(
    'a ::after surface that a negative inset stretches out of the part',
    'relative text-muted-foreground after:absolute after:-inset-2 after:bg-muted',
    'OUT OF STEP',
  ),

  // A class a parent writes for a child it names by `data-slot` is measured on that child.
  alertChild(
    'a text color on a child named by *:data-[slot=…]:',
    '*:data-[slot=alert-description]:text-card',
    'NEW',
  ),
  alertChild(
    'a text color on a hovered child named by [&>[data-slot=…]:hover]:',
    '[&>[data-slot=alert-description]:hover]:text-card',
    'NEW',
  ),
  alertChild(
    'a background on a child named by *:data-[slot=…]:',
    '*:data-[slot=alert-description]:bg-destructive',
    'NEW',
  ),
  alertChild(
    'a class for a child slot that the model places no part for',
    '*:data-[slot=alert-footer]:text-card',
    'OUT OF STEP',
  ),
  // `**:data-[slot=x]:` is read: the part of that slot takes the color at any depth below.
  alertChild(
    'a class that names a slot at any depth with **:, which the part of that slot takes',
    '**:data-[slot=alert-description]:text-card',
    'NEW',
  ),
  alertChild(
    'a class that names a slot at any depth with [&_[data-slot=…]]:',
    '[&_[data-slot=alert-description]]:text-card',
    'OUT OF STEP',
  ),

  // A relative color is computed from the palette's value of its origin token. Only
  // `oklch(from var(--token) L C H)` is, and every other relative color stops the check.
  kbdReads('a relative color that keeps every channel of its origin', '', 'NEW', {
    use: `'bg-[oklch(from_var(--muted-foreground)_l_c_h)]'`,
  }),
  kbdReads('a relative color with calc() on its channels', '', 'NEW', {
    use: `'text-[color:oklch(from_var(--muted)_calc(l_-_0.01)_calc(c*0.5)_h)]'`,
  }),
  kbdReads('a relative color in rgb()', '', 'OUT OF STEP', {
    use: `'bg-[rgb(from_var(--primary)_r_g_b)]'`,
  }),
  kbdReads('a relative color from a variable that is not a color token', '', 'OUT OF STEP', {
    use: `'bg-[oklch(from_var(--brand)_l_c_h)]'`,
  }),
  kbdReads(
    'a relative color whose calc() CSS drops for a minus with no spaces',
    '',
    'OUT OF STEP',
    {
      use: `'bg-[oklch(from_var(--primary)_calc(l-0.1)_c_h)]'`,
    },
  ),
  kbdReads('a relative color with a function inside calc()', '', 'OUT OF STEP', {
    use: `'bg-[oklch(from_var(--primary)_l_calc(c*sin(h))_h)]'`,
  }),

  // `data-[variant=x]:` is decided by the cva variant picked only while the host writes
  // `data-variant` from the same input. Without that the check tries every variant's classes.
  {
    name: 'a host that no longer writes data-variant from the cva variant it picks',
    file: 'bubble/bubble.ts',
    find: `    '[attr.data-variant]': 'variant()',\n`,
    replace: '',
    expect: 'NEW',
  },

  // A variant that negates a disabled condition holds while the part is enabled, so its class
  // is measured. Only a variant that holds while the part is disabled is exempt.
  kbdReads('a class behind not-disabled:', '', 'NEW', { use: `'not-disabled:${FAILS}'` }),
  kbdReads('a class behind not-has-[:disabled,[data-disabled]]:', '', 'NEW', {
    use: `'not-has-[:disabled,[data-disabled]]:${FAILS}'`,
  }),
  kbdReads('a class behind [&:not(:disabled)]:', '', 'NEW', {
    use: `'[&:not(:disabled)]:${FAILS}'`,
  }),
  kbdReads('a class behind aria-[disabled=false]:', '', 'NEW', {
    use: `'aria-[disabled=false]:${FAILS}'`,
  }),

  // CSS system colors have no value in a palette. `text-[CanvasText]` right on the `bg-[Canvas]`
  // of the same element under the same variants is a pair the browser picks, accepted and not
  // measured. A system color in any other place stops the check.
  captionReads(
    'the system color pair on one element',
    'bg-[Canvas] text-[CanvasText]',
    'READ',
  ),
  captionReads(
    'a theme color pair over the system color pair, opaque, so the pair under it is hidden',
    'bg-[Canvas] text-[CanvasText] hover:bg-muted hover:text-muted',
    'NEW',
  ),
  captionReads('text-[CanvasText] with no bg-[Canvas] beside it', 'text-[CanvasText]', 'OUT OF STEP'),
  captionReads(
    'bg-[Canvas] under a theme text color',
    'bg-[Canvas] text-muted-foreground',
    'OUT OF STEP',
  ),
  captionReads(
    'the two system colors under different variants',
    'hover:bg-[Canvas] text-[CanvasText]',
    'OUT OF STEP',
  ),
  captionReads(
    'a theme text color that replaces text-[CanvasText] in one state',
    'bg-[Canvas] text-[CanvasText] hover:text-muted-foreground',
    'OUT OF STEP',
  ),
  captionReads(
    'a translucent theme background over bg-[Canvas]',
    'bg-[Canvas] text-[CanvasText] hover:bg-primary/10',
    'OUT OF STEP',
  ),
  captionReads(
    'another pair of system colors',
    'bg-[Field] text-[FieldText]',
    'OUT OF STEP',
  ),
  captionReads(
    'Canvas and CanvasText the other way round',
    'bg-[CanvasText] text-[Canvas]',
    'OUT OF STEP',
  ),

  // `selection:` paints selected text only. Its text color lies on its own background, the
  // part's text keeps its color when there is none, and a placeholder is never selected.
  captionReads(
    'a selection: text color on the selection: background of the same part',
    'text-muted-foreground selection:bg-primary selection:text-primary',
    'NEW',
  ),
  captionReads(
    'a selection: background with no selection: text color, under the text of the part',
    'text-muted-foreground selection:bg-muted-foreground',
    'NEW',
  ),
  captionReads(
    'a selection: text color with no selection: background, on the surface of the part',
    'text-muted-foreground selection:text-background',
    'NEW',
  ),
  {
    name: 'a selection: pair on a part with a placeholder, which is never drawn on the selection: background',
    file: 'input/input.ts',
    find: 'placeholder:text-muted-foreground',
    replace: 'placeholder:text-muted-foreground selection:bg-foreground selection:text-background',
    expect: 'READ',
  },
  captionReads(
    'a variant written after selection:',
    'text-muted-foreground selection:hover:bg-primary',
    'OUT OF STEP',
  ),
  {
    name: 'selection: colors on a part inside a part that writes them too',
    file: 'native-select/native-select.ts',
    find: "override('bg-[Canvas] text-[CanvasText]', this.userClass()));\n}\n\n@Directive({\n  selector: 'optgroup[",
    replace:
      "override('bg-[Canvas] text-[CanvasText] selection:bg-accent', this.userClass()));\n}\n\n@Directive({\n  selector: 'optgroup[",
    expect: 'OUT OF STEP',
  },

  // A background a part writes for its children by element lies under the text of each child
  // with that element. It replaces the child's own background where its rule wins the cascade,
  // which Tailwind's compiled selector and order decide.
  actionWrites('a background on the button children, by *:[button]:', '*:[button]:bg-background', 'NEW', {
    roots: alertWith(),
    measures: [
      // (0,1,1) beats the Button's own `bg-primary` (0,1,0) and loses to its `hover:` (0,2,0).
      `${ON_BUTTON} [variant=default] | text-primary-foreground | *:[button]:bg-background over`,
      `${ON_BUTTON} [variant=default] | text-primary-foreground | hover:bg-primary/80 over`,
      // An `<a>` is no `button` element, so it keeps the fill it has anywhere else.
      `${ON_LINK} [variant=default] | text-primary-foreground | bg-primary over`,
    ],
    never: [
      `${ON_BUTTON} [variant=default] | text-primary-foreground | bg-primary over`,
      `${ON_LINK} [variant=default] | text-primary-foreground | *:[button]:bg-background over`,
    ],
  }),
  actionWrites(
    'the same behind [[data-slot=alert]>&]:, which holds for a part right inside the Alert',
    '[[data-slot=alert]>&]:*:[button]:bg-background',
    'NEW',
    {
      roots: alertWith(),
      measures: [
        // (0,2,1) beats `hover:` and `dark:` (0,2,0) and loses to `dark:hover:` (0,3,0).
        `${ON_BUTTON} [variant=default] | text-primary-foreground | [[data-slot=alert]>&]:*:[button]:bg-background over`,
        `${ON_BUTTON} [variant=outline] | hover:text-foreground | [[data-slot=alert]>&]:*:[button]:bg-background over`,
        `${ON_BUTTON} [variant=outline] | hover:text-foreground | dark:hover:bg-input/50 over`,
      ],
      never: [
        `${ON_BUTTON} [variant=default] | text-primary-foreground | hover:bg-primary/80 over`,
        `${ON_BUTTON} [variant=outline] | hover:text-foreground | hover:bg-muted over`,
        `${ON_BUTTON} [variant=outline] | aria-expanded:text-foreground | aria-expanded:bg-muted over`,
        `${ON_BUTTON} [variant=outline] | text-card-foreground from Alert | dark:bg-input/30 over`,
      ],
    },
  ),
  actionWrites(
    'a text color beside the background, which goes to the same children',
    '*:[button]:bg-foreground *:[button]:text-foreground',
    'NEW',
    {
      roots: alertWith(),
      measures: [`${ON_BUTTON} [variant=ghost] | *:[button]:text-foreground | *:[button]:bg-foreground over`],
      never: [`alert/alert.ts AlertAction | *:[button]:text-foreground |`],
    },
  ),
  actionWrites(
    'a background on the children with data-slot="button", behind [[data-slot=alert]>&]:',
    '[[data-slot=alert]>&]:*:data-[slot=button]:bg-background',
    'NEW',
    {
      roots: alertWith({ slot: 'button' }),
      measures: [
        `${ON_BUTTON} [variant=default] | text-primary-foreground | [[data-slot=alert]>&]:*:data-[slot=button]:bg-background over`,
      ],
    },
  ),
  // Each of these must stop the check: the class would otherwise be measured on no child, on a
  // child of unknown kind, or not at all.
  actionWrites(
    'a background on the button children of a part whose children name no element',
    '*:[button]:bg-background',
    'OUT OF STEP',
  ),
  actionWrites(
    'a background on children of an element no child of the part has',
    '*:[span]:bg-background',
    'OUT OF STEP',
    { roots: alertWith() },
  ),
  actionWrites(
    'a background on the buttons at any depth, by **:[button]:',
    '**:[button]:bg-background',
    'OUT OF STEP',
    { roots: alertWith() },
  ),
  actionWrites(
    'a background on the hovered button children, by *:[button]:hover:',
    '*:[button]:hover:bg-background',
    'OUT OF STEP',
    { roots: alertWith() },
  ),
  actionWrites(
    'a background on the button children by a selector, [&>button]:',
    '[&>button]:bg-background',
    'OUT OF STEP',
    { roots: alertWith() },
  ),
  actionWrites(
    'a text color on the hovered button children beside a background on them',
    '*:[button]:bg-background *:[button]:hover:text-muted',
    'OUT OF STEP',
    { roots: alertWith() },
  ),
  actionWrites(
    'a background behind [[data-slot=card]>&]: on a part that no root places right inside a card',
    '[[data-slot=card]>&]:*:[button]:bg-background',
    'OUT OF STEP',
    { roots: alertWith() },
  ),
  {
    name: 'a selector that names another element than the fragment gives the part',
    file: 'alert/alert.ts',
    find: "selector: '[t0AlertAction]'",
    replace: "selector: 'div[t0AlertAction]'",
    expect: 'OUT OF STEP',
    roots: alertWith({}, { element: 'section' }),
  },
];
