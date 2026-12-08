// Class override: a part merges the class its consumer passes with `override(own, consumer)`, so a
// consumer's token replaces each token of the part that sets the same property in a state the
// consumer's token covers. This file finds each place where a consumer's token still loses to a
// token of the part, and sorts it by what shadcn's built output does there.
//
// The built files write every `cn-*` rule into the class list and merge with tailwind-merge, so a
// token of a rule and a token of the `.tsx` are one kind of thing in them. Where the part's token
// needs a state or sets a property that the consumer's token does not have, no merge call drops
// it, shadcn's own render loses in the same way, and t0 draws what the built output draws. What
// is left is a conflict: a token that only t0 writes, or a part whose merge call keeps a token
// that `override` drops. order.ts says why the built files are the ones t0 follows.
//
// It has no file access of its own: `read` gives each source, `sheet` is Tailwind's design system,
// and `merge` is the function a part calls.
import * as ng from '@angular/compiler';
import { extendTailwindMerge } from 'tailwind-merge';

import { variantsOf } from '../class-fidelity/house';
import { extractElements, extractMerges, type Forward, type Merge, type Read, type Token } from '../class-tokens/extract';
import type { Sheet } from '../class-tokens/stylesheet';

/** What a part's `cn()` call, or the helper that stands in for it, does with the two class lists. */
export type MergeFunction = (part: string, consumer: string) => string;

/** Where shadcn's built class list has a token from: its `.tsx`, or a `cn-*` rule its build writes in. `undefined`: only t0 writes it. */
export type Origin = 'tsx' | 'rule';

export interface Beaten {
  /** The part's own token that wins over the consumer's. */
  readonly token: string;
  readonly file: string;
  readonly line: number;
  /**
   * `nested`: the part's token has every condition of the consumer's, the consumer's token sets
   * every property it sets, and the merge call kept it. `override` drops these.
   * `dropped`: the merge call dropped a token of the part whose properties the consumer's token
   * does not set, as `cn` drops `leading-snug` for `text-5xl`. `override` keeps these.
   * `partial`: as `nested`, but the part's token also sets a property the consumer's does not,
   * so no merge call can drop it. `crossed`: each token has a condition the other lacks, and the
   * part's token wins when both hold. The consumer has to write the variant out for these two.
   */
  readonly kind: 'nested' | 'dropped' | 'partial' | 'crossed';
}

export interface Conflict {
  /** Where the consumer writes the token. */
  readonly file: string;
  readonly line: number;
  readonly token: string;
  /** `class`, or an input such as `contentClass`. */
  readonly attribute: string;
  /** The class name of the part that merges it. */
  readonly part: string;
  /** `file:line` of the element that is the part. */
  readonly element: string;
  readonly beaten: readonly Beaten[];
}

export interface Found {
  readonly conflicts: readonly Conflict[];
  /**
   * The same shape, where shadcn's own render loses too: the part's token is one of shadcn's
   * `.tsx`, or one of a `cn-*` rule that no merge call can drop (`partial`, `crossed`).
   */
  readonly asReact: readonly Conflict[];
  /**
   * Where t0 and shadcn's own render differ: the part's token is one shadcn writes in its `.tsx`,
   * React's merge keeps it and it wins in its state, and the part's merge call drops it. A
   * consumer's `!important` token is not listed, because it wins in React's render as well.
   */
  readonly overReact: readonly Conflict[];
  /**
   * The same difference for a token of a `cn-*` rule. `override` is how t0 merges a consumer's
   * class, so these do not fail the check. They are the places where t0 draws another thing than
   * the built output, for a state or a line height.
   */
  readonly overRule: readonly Conflict[];
  /** How many elements of the consumer files are a registry part and pass it a class. */
  readonly uses: number;
  /** How many consumer tokens were compared with a part's tokens. */
  readonly compared: number;
  /** `Part.attribute` of each class input that no merge call takes, so nothing was compared for it. */
  readonly unmerged: readonly string[];
}

export interface Input {
  /** Every source of a registry part, by its path from the repo root. */
  readonly parts: readonly string[];
  /** Every source that may pass a class to a part. A part's own source is one. */
  readonly consumers: readonly string[];
  readonly read: Read;
  readonly sheet: Sheet;
  /** The function each merge call runs, by the name it is called by. */
  readonly merge: Readonly<Record<string, MergeFunction>>;
  /** Where shadcn's built class list has `token` of a part from. Left out: every token is t0's own. */
  readonly origin?: (token: Token) => Origin | undefined;
  /** The merge of shadcn's own parts, to list where a part's merge call and React's differ. */
  readonly react?: MergeFunction;
}

type Specificity = readonly [number, number, number];

/** The comma-separated pieces of a selector list, split outside brackets. */
function pieces(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < list.length; i++) {
    const char = list[i]!;
    if (char === '\\') i++;
    else if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth--;
    else if (char === ',' && depth === 0) {
      out.push(list.slice(from, i));
      from = i + 1;
    }
  }
  out.push(list.slice(from));
  return out.map((piece) => piece.trim());
}

/** The specificity of one selector, as CSS counts it. `:where()` counts nothing, `:is()`, `:not()` and `:has()` their greatest argument. */
export function specificity(selector: string): Specificity {
  let [a, b, c] = [0, 0, 0];
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i]!;
    if (char === '\\') i++;
    else if (char === '#') a++;
    else if (char === '.') b++;
    else if (char === '[') {
      b++;
      while (i < selector.length && selector[i] !== ']') i += selector[i] === '\\' ? 2 : 1;
    } else if (char === ':') {
      const element = selector[i + 1] === ':';
      const name = /^:{1,2}([\w-]+)/.exec(selector.slice(i))![1]!;
      i += name.length + (element ? 1 : 0);
      if (selector[i + 1] !== '(') {
        if (element) c++;
        else b++;
        continue;
      }
      let depth = 0;
      const open = i + 1;
      for (i = open; i < selector.length; i++) {
        if (selector[i] === '\\') i++;
        else if (selector[i] === '(' || selector[i] === '[') depth++;
        else if ((selector[i] === ')' || selector[i] === ']') && --depth === 0) break;
      }
      const inner = selector.slice(open + 1, i);
      if (name === 'where') continue;
      if (name === 'is' || name === 'not' || name === 'has' || name === 'matches') {
        const greatest = pieces(inner)
          .map(specificity)
          .sort((x, y) => compare(y, x))[0] ?? [0, 0, 0];
        a += greatest[0];
        b += greatest[1];
        c += greatest[2];
      } else if (element) c++;
      else b++;
    } else if (/[a-zA-Z]/.test(char) && (i === 0 || /[\s>+~(,]/.test(selector[i - 1]!))) {
      c++;
      while (i + 1 < selector.length && /[\w-]/.test(selector[i + 1]!)) i++;
    }
  }
  return [a, b, c];
}

const compare = (x: Specificity, y: Specificity) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];

/** The compounds of one selector, split at each combinator outside brackets. */
function compounds(selector: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i]!;
    if (char === '\\') i++;
    else if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth--;
    else if (depth === 0 && /[\s>+~]/.test(char)) {
      if (i > from) out.push(selector.slice(from, i));
      from = i + 1;
    }
  }
  if (from < selector.length) out.push(selector.slice(from));
  return out;
}

/** Whether the element a selector matches is the one that carries the class written as `&`. */
export function matchesHost(selector: string): boolean {
  const last = compounds(selector.trim()).at(-1) ?? '';
  let depth = 0;
  for (let i = 0; i < last.length; i++) {
    const char = last[i]!;
    if (char === '\\') i++;
    else if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth--;
    else if (char === '&' && depth === 0) return !last.includes('::');
  }
  const wrapped = /^:(?:is|where)\((.*)\)$/s.exec(last);
  return wrapped !== null && pieces(wrapped[1]!).every(matchesHost);
}

interface Shape {
  /** The variants that say when the token applies, sorted. */
  readonly conditions: readonly string[];
  /** The variants that move the token to another element or to a pseudo-element, in order. */
  readonly target: string;
  /** The utility with no variant and no `!`. */
  readonly utility: string;
  readonly important: boolean;
  readonly specificity: Specificity;
}

/** The first style rule of a token's CSS: its selector with the token's own class written as `&`. */
export function selectorOf(css: string, token: string): string | undefined {
  const selector = /(^|\n)\s*([^@\n{}][^{}]*)\{/.exec(css)?.[2]!.trim();
  const unescaped = (name: string) => name.replace(/\\([0-9a-f]{1,6}) ?|\\(.)/gi, (_, hex: string | undefined, char: string) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : char));
  return selector?.replace(/\.((?:\\[0-9a-f]{1,6} ?|\\.|[\w-])+)/gi, (whole, name: string) => (unescaped(name) === token ? '&' : whole));
}

class Shapes {
  readonly #shapes = new Map<string, Shape | undefined>();
  readonly #moves = new Map<string, boolean>();
  constructor(readonly sheet: Sheet) {}

  /** Whether a variant moves the rule off the element that carries the class. */
  moves(variant: string): boolean {
    if (!this.#moves.has(variant)) {
      const css = this.sheet.css(`${variant}:block`);
      const selector = css === undefined ? undefined : selectorOf(css, `${variant}:block`);
      this.#moves.set(variant, selector !== undefined && !matchesHost(selector));
    }
    return this.#moves.get(variant)!;
  }

  /** Every value the token's first rule declares, to tell that `px-0` and `p-0` set the same thing. */
  values(token: string): string {
    const body = /\{([^{}]*)\}/.exec(this.sheet.css(token) ?? '')?.[1] ?? '';
    return [...new Set([...body.matchAll(/:\s*([^;]+);/g)].map((match) => match[1]!.trim()))].sort().join('|');
  }

  /** `undefined` for a token Tailwind compiles to no rule: a marker, a selector of a stylesheet. */
  of(token: string): Shape | undefined {
    if (!this.#shapes.has(token)) {
      const css = this.sheet.css(token);
      const selector = css === undefined ? undefined : selectorOf(css, token);
      const variants = variantsOf(token);
      const last = variants.pop()!;
      const shape: Shape | undefined =
        selector === undefined
          ? undefined
          : {
              conditions: variants.filter((variant) => !this.moves(variant)).sort(),
              target: variants.filter((variant) => this.moves(variant)).join(':'),
              utility: last.replace(/^!|!$/g, ''),
              important: /^!|!$/.test(last),
              specificity: pieces(selector).map((piece) => specificity(piece)).sort(compare)[0]!,
            };
      this.#shapes.set(token, shape);
    }
    return this.#shapes.get(token);
  }
}

// The table that says which utility sets the properties of which. tailwind-merge's own, less one
// row: a font size does not replace a line height, because `text-5xl` reads the `--tw-leading`
// that `leading-snug` sets. projects/registry/src/lib/utils.ts builds the same table for `override`.
const table = extendTailwindMerge({ override: { conflictingClassGroups: { 'font-size': [] } } });
const covered = new Map<string, boolean>();
/** Whether `later` sets every property `earlier` sets. */
export function covers(later: string, earlier: string): boolean {
  const key = `${earlier} ${later}`;
  if (!covered.has(key)) covered.set(key, earlier !== later && !table(key).split(' ').includes(earlier));
  return covered.get(key)!;
}

const words = (text: string) => text.split(/\s+/).filter(Boolean);

const KEYED = /^((?:group-|peer-|in-|has-|not-)*(?:data|aria)-)\[([\w-]+)=(.+)\](\/[\w-]+)?$/;
/** Whether two conditions name one attribute with two values, so both never hold. */
function exclusive(a: string, b: string): boolean {
  const [x, y] = [KEYED.exec(a), KEYED.exec(b)];
  return !!x && !!y && x[1] === y[1] && x[2] === y[2] && x[4] === y[4] && x[3] !== y[3];
}

/**
 * What the stylesheet gives when one consumer token and one token of the part are both on the element, and
 * what the part's merge call gives. `undefined`: the two agree, or the tokens do not meet.
 */
function judge(consumer: string, given: string, token: string, call: MergeFunction, shapes: Shapes): Beaten['kind'] | undefined {
  const [mine, theirs] = [shapes.of(consumer), shapes.of(token)];
  if (!mine || !theirs || theirs.target !== mine.target || consumer === token) return undefined;
  const same = theirs.utility === mine.utility;
  if (!same && !covers(mine.utility, theirs.utility) && !covers(theirs.utility, mine.utility)) {
    // The merge call drops a token whose properties the consumer's token does not set.
    return words(call(token, consumer)).includes(token) ? undefined : 'dropped';
  }
  // Another token of the consumer's may be the one that replaces the part's token.
  if (!words(call(token, given)).includes(token)) return undefined;
  // The part's `!important` token wins over a normal one of the consumer's, in shadcn's render too.
  if (same || (theirs.important && !mine.important)) return undefined;
  if (mine.conditions.some((a) => theirs.conditions.some((b) => exclusive(a, b)))) return undefined;
  if (shapes.values(consumer) === shapes.values(token)) return undefined;
  const wins = compare(theirs.specificity, mine.specificity) || (shapes.sheet.after(token, consumer) ? 1 : -1);
  if (wins < 0) return undefined;
  if (!mine.conditions.every((condition) => theirs.conditions.includes(condition))) return 'crossed';
  return covers(mine.utility, theirs.utility) ? 'nested' : 'partial';
}

/** Compares one consumer token with every token of one merge call. */
function beatenBy(consumer: string, given: string, merge: Merge, call: MergeFunction, shapes: Shapes): { token: Token; kind: Beaten['kind'] }[] {
  const out: { token: Token; kind: Beaten['kind'] }[] = [];
  // A token of the part that the consumer writes too is the consumer's own: it asked for it.
  const seen = new Set<string>(words(given));
  for (const token of merge.tokens) {
    if (seen.has(token.token)) continue;
    seen.add(token.token);
    const kind = judge(consumer, given, token.token, call, shapes);
    if (kind) out.push({ token, kind });
  }
  return out;
}

export function find(input: Input): Found {
  const shapes = new Shapes(input.sheet);
  const merges: Merge[] = [];
  const forwards: Forward[] = [];
  const unmerged: string[] = [];
  const matcher = new ng.SelectorMatcher<string>();
  const selectors = new Set<string>();
  for (const path of input.parts) {
    const found = extractMerges(path, input.read, new Set(Object.keys(input.merge)));
    merges.push(...found.merges);
    forwards.push(...found.forwards);
    unmerged.push(...found.unmerged);
    for (const entry of [...found.merges, ...found.forwards]) {
      const key = `${entry.part} ${entry.selector}`;
      if (!entry.selector || selectors.has(key)) continue;
      selectors.add(key);
      matcher.addSelectables(ng.CssSelector.parse(entry.selector), entry.part);
    }
  }

  /** The merge calls that get the attribute `attribute` of an element that is the part `part`. */
  const reached = (part: string, attribute: string, hops = new Set<string>()): Merge[] => {
    if (hops.has(`${part} ${attribute}`)) return [];
    hops.add(`${part} ${attribute}`);
    return [
      ...merges.filter((merge) => merge.part === part && merge.attribute === attribute),
      ...forwards.filter((forward) => forward.part === part && forward.attribute === attribute).flatMap((forward) => reached(forward.to, forward.as, hops)),
    ];
  };

  const sources = new Set(input.parts);
  const conflicts: Conflict[] = [];
  const asReact: Conflict[] = [];
  const overReact: Conflict[] = [];
  const overRule: Conflict[] = [];
  // A const that two elements name is one place to fix.
  const listed = new Set<string>();
  let [uses, compared] = [0, 0];
  for (const path of input.consumers) {
    for (const element of extractElements(path, input.read)) {
      if (element.classes.length === 0) continue;
      const selector = new ng.CssSelector();
      selector.setElement(element.tag);
      for (const [name, value] of element.attributes) {
        if (name === 'class') words(value).forEach((word) => selector.addClassName(word));
        else selector.addAttribute(name, value);
      }
      const parts = new Set<string>();
      matcher.match(selector, (_, part) => parts.add(part));
      if (parts.size === 0) continue;
      uses++;
      for (const use of element.classes) {
        const given = use.tokens.map((token) => token.token).join(' ');
        for (const part of parts) {
          for (const merge of reached(part, use.attribute)) {
            const call = input.merge[merge.callee];
            if (!call) throw new Error(`${merge.file}:${merge.line} merges with ${merge.callee}(), which the check was given no function for.`);
            for (const token of use.tokens) {
              // A token of another part's own classes, passed on as `[class]="triggerStyle()"`, is not a
              // consumer's utility: it is one of the registry's own, as this part's tokens are.
              if (token.file !== element.file && sources.has(token.file)) continue;
              compared++;
              const beaten = beatenBy(token.token, given, merge, call, shapes);
              const listing = (entries: readonly { token: Token; kind: Beaten['kind'] }[]): Beaten[] => entries.map((entry) => ({ token: entry.token.token, file: entry.token.file, line: entry.token.line, kind: entry.kind }));
              // shadcn's render loses to a token of its `.tsx` whatever the merge call does, and to a token of a rule where no merge call can drop it.
              const lost = (entry: { token: Token; kind: Beaten['kind'] }) => {
                const origin = input.origin?.(entry.token);
                return origin === 'tsx' || (origin === 'rule' && (entry.kind === 'partial' || entry.kind === 'crossed'));
              };
              const split = (react: boolean): Beaten[] => listing(beaten.filter((entry) => lost(entry) === react));
              const row = { file: token.file, line: token.line, token: token.token, attribute: use.attribute, part: merge.part, element: `${element.file}:${element.line}` };
              const key = `${row.file}:${token.start >= 0 ? token.start : row.line}:${row.token}:${row.part}:${merge.line}`;
              if (listed.has(key)) continue;
              listed.add(key);
              if (split(false).length) conflicts.push({ ...row, beaten: split(false) });
              if (split(true).length) asReact.push({ ...row, beaten: split(true) });
              if (input.react && !shapes.of(token.token)?.important) {
                const kept = beatenBy(token.token, given, merge, input.react, shapes).filter((entry) => !beaten.some((other) => other.token.token === entry.token.token));
                const from = (origin: Origin) => listing(kept.filter((entry) => input.origin?.(entry.token) === origin));
                if (from('tsx').length) overReact.push({ ...row, beaten: from('tsx') });
                if (from('rule').length) overRule.push({ ...row, beaten: from('rule') });
              }
            }
          }
        }
      }
    }
  }
  return { conflicts, asReact, overReact, overRule, uses, compared, unmerged };
}

export const line = (conflict: Conflict) =>
  `${conflict.file}:${conflict.line}  ${conflict.attribute}="${conflict.token}" on ${conflict.part} (${conflict.element}) against ${conflict.beaten.map((entry) => `${entry.token} (${entry.kind}, ${entry.file}:${entry.line})`).join(', ')}`;

/** A conflict or a difference from React that stays, because the state the part's token needs does not occur where the consumer writes its class. */
export interface Accepted {
  /** The file of the consumer. */
  readonly file: string;
  /** The class name of the part. */
  readonly part: string;
  /** The part's own token. */
  readonly token: string;
  readonly reason: string;
}

/** The conflicts no row accepts, and the rows that accept nothing now. */
export function settle(conflicts: readonly Conflict[], accepted: readonly Accepted[], kinds: readonly Beaten['kind'][] = ['partial', 'crossed']): { open: Conflict[]; stale: Accepted[] } {
  const used = new Set<Accepted>();
  const open: Conflict[] = [];
  for (const conflict of conflicts) {
    const beaten = conflict.beaten.filter((entry) => {
      // `override` cannot drop a token that also sets another property, or that needs a state the consumer's token does not.
      const row = kinds.includes(entry.kind) ? accepted.find((candidate) => candidate.file === conflict.file && candidate.part === conflict.part && candidate.token === entry.token) : undefined;
      if (row) used.add(row);
      return !row;
    });
    if (beaten.length > 0) open.push({ ...conflict, beaten });
  }
  return { open, stale: accepted.filter((row) => !used.has(row)) };
}
