// The patches of projects/registry/style-patches.json: t0's differences from shadcn in what a
// `cn-*` name draws. scripts/gen-styles.ts applies them to shadcn's eight style files.
//
// A patch is one of two things.
//
// A structural patch says how a part of ui-sdk's Angular build differs from the React part shadcn
// styles: the attribute a state sets, the element a selector must name, the motion utility that
// stands for a keyframe animation. It holds in every style, so it is written as a rewrite and
// applies to whatever value a style carries: `data-[active=true]:ring-3` in one style and
// `data-[active=true]:ring-1` in another both become `data-active:…`. Its kinds:
//   - `variant`   a variant, or a run of variants, written as another, taken off, or dropped
//                 with its token;
//   - `selector`  a piece of text inside a variant, written as another;
//   - `utility`   every utility a pattern matches, written as other tokens under the same variants;
//   - `tokens`    exact tokens for exact tokens, where every style has the same ones.
//
// A look patch (`look`) changes what one style draws: a contrast fix that was measured in that
// style, a length the component writes for it. It names its styles and applies to no other. The
// report lists it for each style it leaves alone, and says whether that style's rule has the same
// tokens, so that a later measurement knows where to look.
import { variantsOf } from '../verification/class-fidelity/house';

/** shadcn's styles, in the order of its style picker, which `STYLE_ORDER` of packages/theme/src/theme/preset.ts also has. scripts/gen-styles.test.ts holds the two together. */
export const SHADCN_STYLES = ['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea'] as const;
type Style = (typeof SHADCN_STYLES)[number];

interface PatchBase {
  /** The `cn-*` name whose rule the patch changes, or several that take the same change. */
  readonly name: string | readonly string[];
  readonly why: string;
}

export interface VariantPatch extends PatchBase {
  readonly kind: 'variant';
  /**
   * A variant as shadcn's rule has it after the house table, such as `data-[active=true]`, or a
   * run of variants that follow each other, such as `has-disabled:[&:not(:has([popover]_:disabled))]`.
   * Several are tried in order, the first that matches a token is the one that rewrites it.
   */
  readonly from: string | readonly string[];
  /** The variant, or the run, written in its place. `""` takes the variant off and keeps the token. `null` drops the token. */
  readonly to: string | null;
}

export interface SelectorPatch extends PatchBase {
  readonly kind: 'selector';
  /** Text inside a variant, such as `:not([popover])`. */
  readonly from: string;
  readonly to: string;
}

export interface UtilityPatch extends PatchBase {
  readonly kind: 'utility';
  /** A pattern that a whole utility matches, such as `^transition(-.+)?$`. */
  readonly from: string;
  /**
   * The tokens written in its place, each under the variants of the token that goes. `[]` drops
   * the token. `$&` at the end of one stands for the utility that matched, whatever value the
   * style carries: `["$&", "[&~[data-slot=tabs-indicator]]:$&"]` keeps a `rounded-xl` and writes
   * it for the next element too.
   */
  readonly to: readonly string[];
}

/** The tokens a utility patch writes for one utility that its pattern matches. */
export const utilityWrites = (patch: UtilityPatch, utility: string): string[] => patch.to.map((entry) => (entry.endsWith('$&') ? entry.slice(0, -2) + utility : entry));

export interface TokensPatch extends PatchBase {
  readonly kind: 'tokens';
  /** Tokens of shadcn's rule, after the house table, that every style has and t0's rule does not. */
  readonly remove: readonly string[];
  /** Tokens t0's rule has in their place. */
  readonly add: readonly string[];
}

export interface LookPatch extends PatchBase {
  readonly kind: 'look';
  /** The styles the change was judged for. It applies to these and to no other. */
  readonly styles: readonly Style[];
  readonly remove: readonly string[];
  readonly add: readonly string[];
  /**
   * Other tokens of the rule that the judgement rests on, such as the tint a text color was
   * measured against. A style that has these and the tokens of `remove` draws the same thing.
   */
  readonly beside?: readonly string[];
}

export type StructuralPatch = VariantPatch | SelectorPatch | UtilityPatch | TokensPatch;
export type Patch = StructuralPatch | LookPatch;
export type PatchKind = Patch['kind'];

export interface PatchFile {
  readonly about: string;
  readonly patches: readonly Patch[];
}

export const namesOf = (patch: Patch): readonly string[] => (typeof patch.name === 'string' ? [patch.name] : patch.name);
export const isStructural = (patch: Patch): patch is StructuralPatch => patch.kind !== 'look';
/** Whether the patch is for the style: a structural patch is for every style. */
export const appliesIn = (patch: Patch, style: string): boolean => patch.kind !== 'look' || (patch.styles as readonly string[]).includes(style);

/**
 * What a patch did to one rule.
 *   - `applied`  it changed the rule.
 *   - `nothing`  a rewrite found nothing of what it rewrites. The style does not carry the
 *                difference, as a toggle whose rule has no `data-[state=on]:` class.
 *   - `missing`  exact tokens are not all there, so nothing was changed. `lacks` names them.
 */
export interface Outcome {
  readonly tokens: string[];
  readonly result: 'applied' | 'nothing' | 'missing';
  readonly lacks?: readonly string[];
}

const NAME = /^cn-[a-z0-9-]+$/;
const isTokens = (value: unknown): value is string[] => Array.isArray(value) && value.every((token) => typeof token === 'string' && token !== '' && !/\s/.test(token));
const run = (text: string) => variantsOf(text);
const unique = (tokens: readonly string[]) => [...new Set(tokens)];

/** Why `patch` is not a patch, or undefined. `where` names it in the message. */
export function invalid(patch: unknown, where: string): string | undefined {
  const entry = patch as Record<string, unknown>;
  if (typeof entry !== 'object' || entry === null) return `${where} must be an object.`;
  const names = typeof entry['name'] === 'string' ? [entry['name']] : entry['name'];
  if (!Array.isArray(names) || names.length === 0 || !names.every((name) => typeof name === 'string' && NAME.test(name))) return `${where}: "name" must be a cn-* name or a list of them.`;
  if (typeof entry['why'] !== 'string' || entry['why'].trim() === '') return `${where}: "why" must give the reason.`;
  switch (entry['kind']) {
    case 'variant': {
      const from = typeof entry['from'] === 'string' ? [entry['from']] : entry['from'];
      if (!isTokens(from) || from.length === 0) return `${where}: "from" must be a variant or a list of variants, without the closing colon.`;
      if (entry['to'] !== null && (typeof entry['to'] !== 'string' || /\s/.test(entry['to']))) return `${where}: "to" must be a variant, "" to take the variant off, or null to drop the token.`;
      if (from.some((variant) => variant.endsWith(':')) || (typeof entry['to'] === 'string' && entry['to'].endsWith(':'))) return `${where}: write a variant without its closing colon.`;
      return undefined;
    }
    case 'selector':
      if (typeof entry['from'] !== 'string' || entry['from'] === '' || typeof entry['to'] !== 'string') return `${where}: "from" and "to" must be text of a variant.`;
      if (entry['to'].includes(entry['from']) && entry['to'].split(entry['from']).length > 2) return `${where}: "to" holds "from" twice, so the rewrite would not stop.`;
      return undefined;
    case 'utility':
      if (typeof entry['from'] !== 'string' || !entry['from'].startsWith('^') || !entry['from'].endsWith('$')) return `${where}: "from" must be a pattern for a whole utility, from ^ to $.`;
      try {
        new RegExp(entry['from']);
      } catch {
        return `${where}: "from" is not a pattern.`;
      }
      if (!isTokens(entry['to'])) return `${where}: "to" must be a list of tokens. [] drops the token.`;
      if (entry['to'].some((token) => token.includes('$&') && token.indexOf('$&') !== token.length - 2)) return `${where}: "$&" stands for the utility that matched, so it ends a token of "to".`;
      return undefined;
    case 'tokens':
    case 'look': {
      if (!isTokens(entry['remove']) || !isTokens(entry['add']) || entry['remove'].length + entry['add'].length === 0) return `${where}: "remove" and "add" must be lists of tokens, and one must hold a token.`;
      if (entry['kind'] === 'tokens') return 'styles' in entry ? `${where}: a patch of kind "tokens" is for every style. Give it the kind "look" to name styles.` : undefined;
      const styles = entry['styles'];
      if (!Array.isArray(styles) || styles.length === 0 || !styles.every((style) => (SHADCN_STYLES as readonly unknown[]).includes(style))) return `${where}: "styles" must name the styles the look was judged for, of ${SHADCN_STYLES.join(', ')}.`;
      if ('beside' in entry && !isTokens(entry['beside'])) return `${where}: "beside" must be a list of tokens.`;
      return undefined;
    }
    default:
      return `${where}: "kind" must be variant, selector, utility, tokens or look.`;
  }
}

function variant(tokens: readonly string[], patch: VariantPatch): Outcome {
  const froms = (typeof patch.from === 'string' ? [patch.from] : patch.from).map(run);
  const to = patch.to === null ? null : patch.to === '' ? [] : run(patch.to);
  let changed = false;
  const result: string[] = [];
  for (const token of tokens) {
    const pieces = variantsOf(token);
    let variants = pieces.slice(0, -1);
    const from = froms.find((wanted) => variants.some((_, at) => wanted.every((piece, offset) => variants[at + offset] === piece)));
    if (!from) {
      result.push(token);
      continue;
    }
    changed = true;
    if (to === null) continue;
    for (let at = 0; at + from.length <= variants.length; at++) {
      if (!from.every((piece, offset) => variants[at + offset] === piece)) continue;
      variants = [...variants.slice(0, at), ...to, ...variants.slice(at + from.length)];
      at += to.length - 1;
    }
    result.push([...variants, pieces.at(-1)!].join(':'));
  }
  return { tokens: unique(result), result: changed ? 'applied' : 'nothing' };
}

function selector(tokens: readonly string[], patch: SelectorPatch): Outcome {
  let changed = false;
  const result = tokens.map((token) => {
    const pieces = variantsOf(token);
    const variants = pieces.slice(0, -1).map((piece) => piece.split(patch.from).join(patch.to));
    const written = [...variants, pieces.at(-1)!].join(':');
    if (written !== token) changed = true;
    return written;
  });
  return { tokens: unique(result), result: changed ? 'applied' : 'nothing' };
}

function utility(tokens: readonly string[], patch: UtilityPatch): Outcome {
  const pattern = new RegExp(patch.from);
  let changed = false;
  const result: string[] = [];
  for (const token of tokens) {
    const pieces = variantsOf(token);
    if (!pattern.test(pieces.at(-1)!)) {
      result.push(token);
      continue;
    }
    const written = utilityWrites(patch, pieces.at(-1)!).map((entry) => [...pieces.slice(0, -1), entry].join(':'));
    if (written.length !== 1 || written[0] !== token) changed = true;
    result.push(...written);
  }
  return { tokens: unique(result), result: changed ? 'applied' : 'nothing' };
}

/** Exact tokens for exact tokens: every token of `remove` must be there. The added ones take the place of the first that goes. */
function exact(tokens: readonly string[], patch: TokensPatch | LookPatch): Outcome {
  const lacks = patch.remove.filter((token) => !tokens.includes(token));
  if (lacks.length > 0) return { tokens: [...tokens], result: 'missing', lacks };
  const at = Math.min(...patch.remove.map((token) => tokens.indexOf(token)), tokens.length);
  const fresh = patch.add.filter((token) => !tokens.includes(token));
  const keep = (token: string) => !patch.remove.includes(token);
  return { tokens: [...tokens.slice(0, at).filter(keep), ...fresh, ...tokens.slice(at).filter(keep)], result: 'applied' };
}

/** One patch on the tokens of one rule, which are shadcn's after the house table and the patches before this one. */
export function applyPatch(tokens: readonly string[], patch: Patch): Outcome {
  switch (patch.kind) {
    case 'variant':
      return variant(tokens, patch);
    case 'selector':
      return selector(tokens, patch);
    case 'utility':
      return utility(tokens, patch);
    case 'tokens':
    case 'look':
      return exact(tokens, patch);
  }
}

/** A patch that left a rule as it was, where it should have changed it. The generator fails on one. */
export interface Unapplied {
  /** The place of the patch in the file, from 0. */
  readonly patch: number;
  readonly kind: PatchKind;
  readonly name: string;
  readonly why: string;
  /** What the style's rule lacks. */
  readonly because: string;
}

/** The tokens of the rule of `name` in `style` after every patch that is for both, in the order of the file. */
export function patched(name: string, tokens: readonly string[], patches: readonly Patch[], style: string, unapplied: Unapplied[] = []): string[] {
  let result = [...tokens];
  patches.forEach((patch, index) => {
    if (!namesOf(patch).includes(name) || !appliesIn(patch, style)) return;
    const outcome = applyPatch(result, patch);
    if (outcome.result === 'missing') unapplied.push({ patch: index, kind: patch.kind, name, why: patch.why, because: `the rule has no ${outcome.lacks!.join(' ')}` });
    result = outcome.tokens;
  });
  return result;
}

/**
 * Whether a style a look patch leaves alone draws what the patch was judged on: its rule has
 * every token the patch removes and every token of `beside`.
 */
export const sameTokens = (patch: LookPatch, tokens: readonly string[]): boolean => [...patch.remove, ...(patch.beside ?? [])].every((token) => tokens.includes(token));
