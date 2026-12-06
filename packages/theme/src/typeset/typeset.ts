import { FONT_DEFINITIONS, type Font } from '../theme/preset';
import { TYPESET_CSS } from './typeset-css';

/** `inherit` takes the surrounding font. `theme` reads `--font-sans`. */
export type TypesetBodyFont = 'inherit' | 'theme' | Font;
/** `body` reuses the body slot. `theme` reads `--font-heading`. */
export type TypesetHeadingFont = 'body' | 'theme' | Font;
/** `theme` reads `--font-mono`. */
export type TypesetMonoFont = 'theme' | Font;

export const TYPESET_SIZES = ['1em', '14px', '15px', '16px', '18px'] as const;
export const TYPESET_LEADINGS = [1.75, 1.6, 1.9] as const;
export const TYPESET_FLOWS = ['1.25em', '1em', '2em'] as const;
/** Measure in characters, mapped to a max inline size the way shadcn's builder does. */
export const TYPESET_MEASURES = { 60: '28em', 70: '33em', 80: '37em', 90: '42em' } as const;

export interface Typeset {
  readonly body: TypesetBodyFont;
  readonly heading: TypesetHeadingFont;
  readonly mono: TypesetMonoFont;
  readonly size: (typeof TYPESET_SIZES)[number];
  readonly leading: (typeof TYPESET_LEADINGS)[number];
  readonly flow: (typeof TYPESET_FLOWS)[number];
  readonly measure?: keyof typeof TYPESET_MEASURES;
}

export type TypesetVar =
  | 'typeset-font-body'
  | 'typeset-font-heading'
  | 'typeset-font-mono'
  | 'typeset-size'
  | 'typeset-leading'
  | 'typeset-flow'
  | 'typeset-measure';

export const TYPESET_PRESETS = {
  docs: {
    body: 'theme',
    heading: 'theme',
    mono: 'theme',
    size: '15px',
    leading: 1.75,
    flow: '1.25em',
  },
  article: {
    body: 'lora',
    heading: 'body',
    mono: 'theme',
    size: '18px',
    leading: 1.75,
    flow: '1.25em',
    measure: 70,
  },
  chat: { body: 'inherit', heading: 'body', mono: 'theme', size: '1em', leading: 1.6, flow: '1em' },
} as const satisfies Record<string, Typeset>;

const stack = (font: Font) => FONT_DEFINITIONS[font].stack;

/** Variables a typeset class sets, keyed without the leading `--`. */
export function compileTypeset(typeset: Typeset): Partial<Record<TypesetVar, string>> {
  const { body, heading, mono, measure } = typeset;
  return {
    'typeset-font-body':
      body === 'inherit' ? 'inherit' : body === 'theme' ? 'var(--font-sans)' : stack(body),
    'typeset-font-heading':
      heading === 'body'
        ? 'var(--typeset-font-body)'
        : heading === 'theme'
          ? 'var(--font-heading)'
          : stack(heading),
    'typeset-font-mono': mono === 'theme' ? 'var(--font-mono)' : stack(mono),
    'typeset-size': typeset.size,
    'typeset-leading': String(typeset.leading),
    'typeset-flow': typeset.flow,
    ...(measure === undefined ? {} : { 'typeset-measure': TYPESET_MEASURES[measure] }),
  };
}

const CLASS_NAME = /^[a-z][a-z0-9-]*$/;

/** The base stylesheet followed by one `.typeset-<name>` class per entry. */
export function typesetToCss(typesets: Readonly<Record<string, Typeset>>): string {
  const classes = Object.entries(typesets).map(([name, typeset]) => {
    if (!CLASS_NAME.test(name))
      throw new RangeError(`typeset name must match ${CLASS_NAME}: ${name}`);
    const decls = Object.entries(compileTypeset(typeset)).map(
      ([key, value]) => `    --${key}: ${value};`,
    );
    return [`  :where(.typeset-${name}) {`, ...decls, '  }'].join('\n');
  });
  return `${TYPESET_CSS}\n@layer components {\n${classes.join('\n\n')}\n}\n`;
}
