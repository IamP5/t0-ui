// Which of several color classes that reach one element wins the CSS cascade. Nothing here is a
// table of Tailwind variants: each class is compiled by Tailwind with the registry's own
// stylesheets, and the winner is read from the selector and the order Tailwind gives it.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import postcss from 'postcss';
import { __unstable__loadDesignSystem, compile } from 'tailwindcss';

/** Ids, then classes, attributes and pseudo-classes, then elements and pseudo-elements. */
export type Specificity = readonly [number, number, number];

const PROPERTY = { bg: 'background-color', text: 'color' } as const;
export type ColorProperty = keyof typeof PROPERTY;

const NAME = /^(?:[\w-]|[^\x00-\x7f]|\\.)+/;
/** Pseudo-elements that CSS also accepts with one colon. */
const LEGACY_PSEUDO_ELEMENTS = ['before', 'after', 'first-line', 'first-letter'];

const more = (x: Specificity, y: Specificity) =>
  x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] > y[2];

/** `text` split on `separator` outside brackets, parentheses and strings. */
function splitOutside(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === '\\') i++;
    else if (quote) quote = ch === quote ? '' : quote;
    else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (ch === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/** The index after the bracket that closes the one at `open`. */
function closing(text: string, open: number): number {
  const pair = text[open] === '(' ? ')' : ']';
  let depth = 0;
  let quote = '';
  for (let i = open; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === '\\') i++;
    else if (quote) quote = ch === quote ? '' : quote;
    else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === text[open]) depth++;
    else if (ch === pair && --depth === 0) return i + 1;
  }
  throw new Error(`cannot read the selector ${text}: a bracket is not closed`);
}

/**
 * The specificity of one complex selector, as Selectors Level 4 defines it. `:is()`, `:not()` and
 * `:has()` count as their most specific argument and `:where()` as nothing. A form this does not
 * compute throws: a selector list, the nesting selector, a namespace, and `:nth-child(… of S)`.
 */
export function specificity(selector: string): Specificity {
  const refuse = (why: string): never => {
    throw new Error(`cannot compute the specificity of the selector ${selector}: ${why}`);
  };
  if (splitOutside(selector, ',').length > 1) refuse('it is a list of selectors');
  let ids = 0;
  let classes = 0;
  let elements = 0;
  let i = 0;
  const name = (): string => {
    const found = NAME.exec(selector.slice(i));
    if (!found) return refuse(`no name at ${selector.slice(i)}`);
    i += found[0].length;
    return found[0];
  };
  while (i < selector.length) {
    const ch = selector[i]!;
    if (/[\s>+~*]/.test(ch)) i++;
    else if (ch === '#') {
      i++;
      name();
      ids++;
    } else if (ch === '.') {
      i++;
      name();
      classes++;
    } else if (ch === '[') {
      i = closing(selector, i);
      classes++;
    } else if (selector.startsWith('::', i)) {
      i += 2;
      name();
      if (selector[i] === '(') i = closing(selector, i);
      elements++;
    } else if (ch === ':') {
      i++;
      const pseudo = name().toLowerCase();
      if (selector[i] !== '(') {
        if (LEGACY_PSEUDO_ELEMENTS.includes(pseudo)) elements++;
        else classes++;
        continue;
      }
      const end = closing(selector, i);
      const inside = selector.slice(i + 1, end - 1);
      i = end;
      if (pseudo === 'where') continue;
      if (['is', 'not', 'has', 'matches'].includes(pseudo)) {
        // A relative selector in :has() starts with a combinator, which counts for nothing.
        const top = splitOutside(inside, ',')
          .map((argument) => specificity(argument.trim()))
          .reduce((x, y) => (more(y, x) ? y : x));
        ids += top[0];
        classes += top[1];
        elements += top[2];
      } else if (/^nth-(last-)?child$/.test(pseudo) && /\sof\s/.test(inside))
        refuse(`:${pseudo}() takes a selector`);
      else classes++;
    } else if (NAME.test(ch)) {
      name();
      elements++;
    } else refuse(`${ch} at ${selector.slice(i)}`);
  }
  return [ids, classes, elements];
}

/** How Tailwind declares the color of one class. */
export interface Declared {
  readonly selector: string;
  readonly specificity: Specificity;
  readonly important: boolean;
}

/** The rule in `css` that sets `property`. Throws unless there is exactly one selector to read. */
export function declared(css: string, property: ColorProperty, raw: string): Declared {
  const refuse = (why: string): never => {
    throw new Error(
      `cannot tell where ${raw} stands in the cascade: ${why}. The check reads one rule with one selector that sets ${PROPERTY[property]}. Teach declared() in verification/text-contrast/cascade.ts the form.`,
    );
  };
  const found = new Map<string, boolean>();
  postcss.parse(css).walkDecls(PROPERTY[property], (decl) => {
    let rule: postcss.Container | postcss.Document | undefined = decl.parent;
    while (rule && rule.type !== 'rule') rule = rule.parent;
    if (!rule) return refuse('the declaration is in no rule');
    for (let up = rule.parent; up; up = up.parent)
      if (up.type === 'rule') return refuse('the rule is nested in another rule');
    found.set((rule as postcss.Rule).selector, decl.important === true);
  });
  if (found.size !== 1)
    return refuse(
      found.size === 0
        ? `Tailwind compiles no rule that sets ${PROPERTY[property]} for it`
        : `Tailwind compiles ${found.size} rules for it, with different selectors`,
    );
  const [[selector, important]] = [...found] as [[string, boolean]];
  try {
    return { selector, specificity: specificity(selector), important };
  } catch (error) {
    return refuse((error as Error).message);
  }
}

export interface Cascade {
  /** The selector Tailwind compiles for `raw`, its specificity, and whether it is `!important`. */
  declared(raw: string, property: ColorProperty): Declared;
  /**
   * The class whose declaration of `property` wins where all of `raws` reach one element and
   * every condition in their selectors holds: `!important` first, then specificity, then the
   * later rule in the stylesheet. All utilities are in one cascade layer.
   */
  winner(raws: readonly string[], property: ColorProperty): string;
  /** The classes of `raws` in the order of their rules in a stylesheet Tailwind builds from them. */
  inSheetOrder(raws: readonly string[], property: ColorProperty): Promise<string[]>;
}

const STYLES = 'projects/registry/src/styles';
/** What an app gets from the registry. `theme.css` defines the `dark:` variant. */
const SHEETS = ['theme.css', 'motion.css', 'typeset.css'];

/** Tailwind's design system with the registry's stylesheets loaded, as the build has it. */
export async function loadCascade(root: string): Promise<Cascade> {
  const require = createRequire(join(root, 'package.json'));
  const css = ['@import "tailwindcss";', ...SHEETS.map((file) => `@import "./${file}";`)].join(
    '\n',
  );
  const options = {
    base: join(root, STYLES),
    loadStylesheet: async (id: string, base: string) => {
      const path =
        id === 'tailwindcss'
          ? require.resolve('tailwindcss/index.css')
          : id.startsWith('.')
            ? resolve(base, id)
            : require.resolve(id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  };
  const design = await __unstable__loadDesignSystem(css, options);

  const known = new Map<string, Declared>();
  const declaredFor = (raw: string, property: ColorProperty): Declared => {
    const id = `${property} ${raw}`;
    let found = known.get(id);
    if (!found) {
      const compiled = design.candidatesToCss([raw])[0];
      if (compiled == null)
        throw new Error(
          `cannot tell where ${raw} stands in the cascade: Tailwind compiles no CSS for it.`,
        );
      known.set(id, (found = declared(compiled, property, raw)));
    }
    return found;
  };

  const won = new Map<string, string>();
  return {
    declared: declaredFor,
    winner(raws, property) {
      const list = [...new Set(raws)];
      const id = `${property} ${list.join(' ')}`;
      const before = won.get(id);
      if (before !== undefined) return before;
      // The position of each class in the stylesheet Tailwind would write for these classes.
      const order = new Map(design.getClassOrder(list));
      const ranked = list.map((raw) => {
        const at = order.get(raw);
        if (at == null)
          throw new Error(
            `cannot tell where ${raw} stands in the cascade: Tailwind gives it no place in the stylesheet.`,
          );
        return { raw, at, ...declaredFor(raw, property) };
      });
      const top = ranked.reduce((x, y) => {
        if (x.important !== y.important) return y.important ? y : x;
        if (more(y.specificity, x.specificity)) return y;
        if (more(x.specificity, y.specificity)) return x;
        return y.at > x.at ? y : x;
      });
      won.set(id, top.raw);
      return top.raw;
    },
    async inSheetOrder(raws, property) {
      const sheet = (await compile(css, options)).build([...raws]);
      const selectors: string[] = [];
      postcss.parse(sheet).walkRules((rule) => void selectors.push(rule.selector));
      const place = (raw: string) => {
        const { selector } = declaredFor(raw, property);
        const at = selectors.indexOf(selector);
        if (at === -1)
          throw new Error(`the stylesheet Tailwind builds has no rule ${selector} for ${raw}`);
        return at;
      };
      return [...raws].sort((x, y) => place(x) - place(y));
    },
  };
}

/** Selectors whose specificity Selectors Level 4 states. */
const KNOWN: readonly (readonly [string, Specificity])[] = [
  ['ul ol li.red', [0, 1, 3]],
  ['#x34y', [1, 0, 0]],
  [':is(em, #foo)', [1, 0, 0]],
  ['.qux:where(em, #foo#bar#baz)', [0, 1, 0]],
  [':not(em, strong#foo)', [1, 0, 1]],
  ['li:nth-child(2n + 1)::before', [0, 1, 2]],
];

/** Real classes of the registry that meet on one element: a Button and what a part above writes for it. */
const SAMPLE = [
  'bg-primary',
  'bg-background',
  'hover:bg-primary/80',
  'hover:bg-muted',
  'aria-expanded:bg-muted',
  'dark:bg-input/30',
  'dark:hover:bg-input/50',
  '*:[button]:bg-background',
  '*:data-[slot=button]:bg-background',
  '[[data-slot=code-block]>&]:*:[button]:bg-background',
];

/**
 * The check's reading of the cascade against known values and against the stylesheet Tailwind
 * builds: the specificity of selectors the standard gives a value for, and for the sample the
 * order of the rules in the built stylesheet, which must be the order winner() goes by.
 */
export async function checkCascade(cascade: Cascade): Promise<string[]> {
  const problems: string[] = [];
  for (const [selector, expected] of KNOWN) {
    const got = specificity(selector);
    if (got.join() !== expected.join())
      problems.push(`cascade: ${selector} reads (${got.join()}) here and is (${expected.join()}).`);
  }
  try {
    const sheet = await cascade.inSheetOrder(SAMPLE, 'bg');
    for (let i = 0; i < sheet.length; i++) {
      for (let j = i + 1; j < sheet.length; j++) {
        const [first, later] = [
          cascade.declared(sheet[i]!, 'bg'),
          cascade.declared(sheet[j]!, 'bg'),
        ];
        // The later rule wins unless the earlier one is more specific.
        const expected = more(first.specificity, later.specificity) ? sheet[i]! : sheet[j]!;
        const got = cascade.winner([sheet[j]!, sheet[i]!], 'bg');
        if (got !== expected)
          problems.push(
            `cascade: of ${sheet[i]} and ${sheet[j]} the check picks ${got}, and in the stylesheet Tailwind builds ${expected} wins. Fix winner() in verification/text-contrast/cascade.ts.`,
          );
      }
    }
  } catch (error) {
    problems.push(`cascade: ${(error as Error).message}`);
  }
  return problems;
}
