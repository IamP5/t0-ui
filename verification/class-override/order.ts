// Merge order: shadcn's build writes the tokens of each `cn-*` rule into the class list of the
// element that names it, in front of the tokens of the `.tsx`, and tailwind-merge resolves the
// list: where it is built, and again where a component passes its list to the component it
// renders. Of two tokens that set one property under the same variants the later one stays, and a
// font size takes out a line height before it. The built files, ui.shadcn.com/r/styles/ui-sdk-nova/<name>.json,
// are what a consumer installs and what the docs pages draw. t0 follows them, and not the order of
// the rules in the style, which only the block previews load.
//
// This file finds each part whose own list resolves to another token than the built list: it
// keeps a token the built list loses, or its own order takes out a token the built list keeps.
//
// K6 cannot see it: it compares the tokens of a part one by one, and both tokens are there.
import { twMerge } from 'tailwind-merge';

import type { ShadcnClasses, ShadcnPart } from '../../scripts/gen-shadcn-classes';

export interface Misordered {
  /** shadcn's name of the part, and the t0 part that stands in for it. */
  readonly part: string;
  readonly local: string;
  /** The token that stays, and the token tailwind-merge takes out for it. */
  readonly winner: string;
  readonly loser: string;
  /**
   * `after`: the built list loses the loser, and t0 writes it after the winner. `alone`: the built
   * list loses the loser, and t0 writes it and not the winner. `both`: the built list loses the
   * loser, and t0 writes both in a class that no merge call resolves, so the stylesheet decides.
   * `dropped`: the built list keeps the loser, and t0 writes the winner after it.
   */
  readonly how: 'after' | 'alone' | 'both' | 'dropped';
}

/** One token of a class list, in the order tailwind-merge gets it. */
export interface Written {
  readonly token: string;
  /** For a token of a cva function: the function, and `base`, `compound` or `axis=value`. */
  readonly cva?: string;
  readonly segment?: string;
}

/** One token of shadcn's built list of an element. */
export interface Built extends Written {
  /** The `cn-*` name whose rule holds the token. Left out for a token of the `.tsx`. */
  readonly rule?: string;
  /** Whether the part writes the token itself. `false`: the component it renders writes it. */
  readonly own: boolean;
}

/** A token the built list of an element loses, and the later token that takes it out. */
export interface Lost {
  readonly loser: Built;
  readonly winner: Built;
}

const isName = (token: string) => /^cn-[a-z0-9-]+$/.test(token);

/** Whether two tokens of one class list can be on the element at once: not two values of one cva axis. */
const together = (a: Written, b: Written) => {
  if (a.cva === undefined || a.cva !== b.cva || a.segment === b.segment) return true;
  const [x, y] = [a.segment?.split('=') ?? [], b.segment?.split('=') ?? []];
  return x.length < 2 || y.length < 2 || x[0] !== y[0];
};

const taken = new Map<string, boolean>();
/** Whether tailwind-merge takes `earlier` out of a list that has `later` after it. */
export function takesOut(later: string, earlier: string): boolean {
  const key = `${earlier} ${later}`;
  if (!taken.has(key)) taken.set(key, earlier !== later && !twMerge(key).split(' ').includes(earlier));
  return taken.get(key)!;
}

/** Each pair of a list where the later token takes the earlier one out, and no later copy of the earlier one puts it back. */
function pairs<T extends Written>(list: readonly T[]): { loser: T; winner: T }[] {
  const out: { loser: T; winner: T }[] = [];
  list.forEach((loser, at) => {
    for (let i = at + 1; i < list.length; i++) {
      const winner = list[i]!;
      if (!together(loser, winner) || !takesOut(winner.token, loser.token)) continue;
      if (list.slice(i + 1).some((again) => again.token === loser.token && together(again, loser) && together(again, winner))) continue;
      out.push({ loser, winner });
    }
  });
  return out;
}

export interface Input {
  readonly classes: Pick<ShadcnClasses, 'rules'>;
  /** Every part of every shadcn component, by name. */
  readonly parts: Readonly<Record<string, ShadcnPart>>;
  /** shadcn's name of the part to check, and the t0 part that stands in for it. */
  readonly part: string;
  readonly local: string;
  /** Each class list of the t0 part, its tokens in the order its merge call gets them. */
  readonly sequences: readonly (readonly Written[])[];
  /** Set when the part has no merge call: `sequences` is every token it writes, and all of them reach the element. */
  readonly unmerged?: boolean;
  /** The token t0 writes for a token of shadcn's, `undefined` when it writes none. */
  readonly rewrite: (token: string) => string | undefined;
  /** Whether t0 writes nothing for a `cn-*` name, by a row of the house table. */
  readonly dropped?: (name: string) => boolean;
}

/**
 * The built list of each element of a shadcn part: the list of the root element of the component
 * it renders, then each cva function it calls, then its own tokens. A `cn-*` name gives the
 * tokens of its rule, in front of the other tokens of the list that names it. A cva function
 * gives every value of every axis, and `together` says which of them meet.
 */
export function builtLists(input: Pick<Input, 'classes' | 'parts' | 'dropped'>, name: string, seen: ReadonlySet<string> = new Set()): Built[][] {
  const part = input.parts[name];
  if (!part || seen.has(name)) return [];
  const next = new Set([...seen, name]);
  const inlined = (tokens: readonly string[], at: Pick<Built, 'cva' | 'segment'> = {}): Built[] => [
    ...tokens.filter((token) => isName(token) && !input.dropped?.(token)).flatMap((rule) => (input.classes.rules[rule] ?? []).map((token) => ({ token, rule, own: true, ...at }))),
    ...tokens.filter((token) => !isName(token)).map((token) => ({ token, own: true, ...at })),
  ];
  const cva = (called: string): Built[] => {
    const target = input.parts[called];
    if (!target) return [];
    return [
      ...inlined(target.base ?? [], { cva: called, segment: 'base' }),
      ...Object.entries(target.variants ?? {}).flatMap(([axis, values]) => Object.entries(values).flatMap(([value, tokens]) => inlined(tokens, { cva: called, segment: `${axis}=${value}` }))),
      ...inlined(target.compound ?? [], { cva: called, segment: 'compound' }),
    ];
  };
  if (!part.elements) return [cva(name)];
  return part.elements.map((element) => {
    const root = (builtLists(input, element.tag, next)[0] ?? []).map((token) => ({ ...token, own: false }));
    return [...root, ...(element.calls ?? []).flatMap(cva), ...inlined(element.tokens)];
  });
}

export interface Review {
  /** How many elements of the shadcn part write a class of their own, and for how many of them a list of the t0 part stands in. */
  readonly elements: number;
  readonly compared: number;
  /** Every token the built lists of the part lose, with the token that takes it out. */
  readonly lost: readonly Lost[];
  /** The ones of `lost` in an element that no list of the t0 part stands in for, so nothing was compared. */
  readonly unseen: readonly Lost[];
  readonly found: readonly Misordered[];
}

export function review(input: Input): Review {
  const found = new Map<string, Misordered>();
  const add = (entry: Omit<Misordered, 'part' | 'local'>) => found.set(`${entry.how === 'dropped'} ${entry.loser} ${entry.winner}`, { part: input.part, local: input.local, ...entry });
  const lost: Lost[] = [];
  const unseen: Lost[] = [];
  let [elements, compared] = [0, 0];
  for (const built of builtLists(input, input.part)) {
    const own = [...new Set(built.filter((token) => token.own).flatMap((token) => input.rewrite(token.token) ?? []))];
    // An element that only passes its consumer's class on has no list of its own to resolve.
    if (own.length === 0) continue;
    elements++;
    // A list of the t0 part stands in for the element only when it holds most of what the element itself writes.
    const lists = input.sequences.filter((sequence) => {
      const has = new Set(sequence.map((entry) => entry.token));
      return own.filter((token) => has.has(token)).length * 2 > own.length;
    });
    const all = pairs(built);
    // A pair that the component it renders writes alone is found under that component's own name.
    const losses = all.filter((pair) => pair.loser.own || pair.winner.own);
    lost.push(...losses);
    if (lists.length > 0) compared++;
    else unseen.push(...losses);
    for (const { loser, winner } of losses) {
      const [mine, theirs] = [input.rewrite(loser.token), input.rewrite(winner.token)];
      if (mine === undefined || mine === theirs) continue;
      for (const sequence of lists) {
        const places = (token: string | undefined) => sequence.flatMap((entry, at) => (entry.token === token ? [{ entry, at }] : []));
        // A token that two cva functions write is the built list's loser only where the same function and value write it.
        const spots = places(mine);
        const same = spots.filter((place) => place.entry.cva === loser.cva && place.entry.segment === loser.segment);
        for (const kept of same.length > 0 ? same : spots) {
          const winners = places(theirs);
          const won = winners.filter((place) => together(place.entry, kept.entry));
          // This place is another value of the winner's own cva axis, not the token the built list loses.
          if (won.length === 0 && winners.length > 0) continue;
          if (input.unmerged && won.length > 0) add({ winner: winner.token, loser: loser.token, how: 'both' });
          else if (!won.some((place) => place.at > kept.at && takesOut(theirs!, mine))) add({ winner: winner.token, loser: loser.token, how: won.length === 0 ? 'alone' : 'after' });
        }
      }
    }
    if (input.unmerged) continue;
    const gone = new Set(all.map((pair) => pair.loser.token));
    const stays = new Set(built.filter((token) => !gone.has(token.token)).flatMap((token) => input.rewrite(token.token) ?? []));
    const called = new Set(built.map((token) => token.cva));
    for (const sequence of lists) {
      for (const { loser, winner } of pairs(sequence)) {
        // A cva function that shadcn's element does not call is the look t0 gives the part, as ButtonStyle on a trigger: it is compared under its own name.
        if (loser.cva !== undefined && !called.has(loser.cva)) continue;
        if (stays.has(loser.token)) add({ winner: winner.token, loser: loser.token, how: 'dropped' });
      }
    }
  }
  return { elements, compared, lost, unseen, found: [...found.values()] };
}

export const orderLine = (entry: Misordered) =>
  entry.how === 'dropped'
    ? `${entry.local} (shadcn ${entry.part}): shadcn's built class list keeps ${entry.loser}, and t0 passes ${entry.winner} to its merge call after it, which takes it out`
    : `${entry.local} (shadcn ${entry.part}): shadcn's built class list ends with ${entry.winner}, which takes ${entry.loser} out, and t0 ` +
      (entry.how === 'alone'
        ? `writes ${entry.loser} and not ${entry.winner}`
        : entry.how === 'both'
          ? `writes both in a class that no merge call resolves`
          : `passes ${entry.loser} to its merge call after ${entry.winner}`);
