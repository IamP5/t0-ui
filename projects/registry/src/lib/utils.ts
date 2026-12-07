import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge, twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// A font size leaves a line height standing: `text-5xl` reads the `--tw-leading` that the
// component's `leading-snug` sets, as it does where the two sit in different cascade layers.
const merge = extendTailwindMerge({ override: { conflictingClassGroups: { 'font-size': [] } } });

interface Parsed {
  readonly token: string;
  /** The variants, in order. */
  readonly variants: readonly string[];
  /** Whether a variant puts the rule on another element or on a pseudo-element. */
  readonly moves: boolean;
  readonly utility: string;
  readonly important: boolean;
}

const MOVES = /^(\*\*?|before|after|placeholder|file|marker|selection|backdrop|first-letter|first-line|details-content)$/;

/** Whether `[&_svg]` and the like select something other than the element that has the class. */
function movesOff(variant: string): boolean {
  if (MOVES.test(variant)) return true;
  if (!variant.startsWith('[')) return false;
  if (variant.includes('::')) return true;
  const at = variant.indexOf('&');
  if (at < 0) return false;
  const rest = variant.slice(at + 1, -1);
  let depth = 0;
  for (const char of rest) {
    if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth--;
    else if (depth === 0 && '_>+~'.includes(char)) return true;
  }
  return false;
}

const parsed = new Map<string, Parsed>();

function parse(token: string): Parsed {
  let found = parsed.get(token);
  if (!found) {
    const pieces: string[] = [];
    let depth = 0;
    let from = 0;
    for (let i = 0; i < token.length; i++) {
      const char = token[i];
      if (char === '[' || char === '(') depth++;
      else if (char === ']' || char === ')') depth--;
      else if (char === ':' && depth === 0) {
        pieces.push(token.slice(from, i));
        from = i + 1;
      }
    }
    const last = token.slice(from);
    found = { token, variants: pieces, moves: pieces.some(movesOff), utility: last.replace(/^!|!$/g, ''), important: /^!|!$/.test(last) };
    parsed.set(token, found);
  }
  return found;
}

const beaten = new Map<string, boolean>();

/** Whether `theirs` applies in every state `mine` applies in, and sets every property `mine` sets. */
function beats(theirs: Parsed, mine: Parsed): boolean {
  if (mine.token === theirs.token) return true;
  if (mine.important && !theirs.important) return false;
  if (mine.moves || theirs.moves) {
    if (mine.variants.join(':') !== theirs.variants.join(':')) return false;
  } else if (!theirs.variants.every((variant) => mine.variants.includes(variant))) return false;
  const pair = `${mine.utility} ${theirs.utility}`;
  let dropped = beaten.get(pair);
  if (dropped === undefined) {
    dropped = mine.utility !== theirs.utility && !merge(pair).split(' ').includes(mine.utility);
    beaten.set(pair, dropped);
  }
  return dropped;
}

const overridden = new Map<string, string>();

/**
 * The classes of a component, then the classes its consumer passes. A consumer's class replaces
 * each class of the component that sets the same property in a state the consumer's class also
 * covers: `gap-0` replaces `gap-4` and `has-data-[size=xs]:gap-2`, and `hover:bg-muted` replaces
 * `dark:hover:bg-input/50` and leaves `bg-background`. `cn` alone keeps a class that has a variant
 * the other lacks.
 */
export function override(own: ClassValue, consumer: ClassValue): string {
  const base = cn(own);
  const given = cn(consumer);
  if (!given) return base;
  const key = `${base}\n${given}`;
  let result = overridden.get(key);
  if (result === undefined) {
    const theirs = given.split(' ').map(parse);
    const kept = base.split(' ').filter((token) => token && !theirs.some((other) => beats(other, parse(token))));
    result = [...kept, given].join(' ');
    if (overridden.size > 2000) overridden.clear();
    overridden.set(key, result);
  }
  return result;
}
