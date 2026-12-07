// Layer order: two `cn-*` names on one element of shadcn's sit in one cascade layer, so for one
// property the rule the style writes later wins, whatever order the `.tsx` names them in. t0
// writes the tokens of both rules into one `cn()` call, where the later argument wins. This file
// finds each part whose argument order gives another winner than shadcn's stylesheet order.
//
// K6 cannot see it: it compares the tokens of a part one by one, and both tokens are there.
import type { ShadcnClasses, ShadcnPart } from '../../scripts/gen-shadcn-classes';
import { variantsOf } from '../class-fidelity/house';
import { covers } from './find';

export interface Misordered {
  /** shadcn's name of the part, and the t0 part that stands in for it. */
  readonly part: string;
  readonly local: string;
  /** The token shadcn's stylesheet order ends with, and the rule that holds it. */
  readonly winner: string;
  readonly winnerRule: string;
  /** The token t0's argument order ends with, and the rule that holds it. */
  readonly loser: string;
  readonly loserRule: string;
  /** `after`: t0 writes the loser after the winner. `alone`: t0 writes the loser and not the winner. */
  readonly how: 'after' | 'alone';
}

const isName = (token: string) => /^cn-[a-z0-9-]+$/.test(token);
const conditions = (token: string) => variantsOf(token).slice(0, -1).sort().join(':');
const utility = (token: string) => variantsOf(token).at(-1)!;

/** `cn-*` names that one source gives an element. `together`: all of them at once, not one of them. */
interface Names {
  readonly names: readonly string[];
  readonly together: boolean;
}

/**
 * For each element of a shadcn part, the `cn-*` names it can carry: the names the element writes,
 * the names of the root element of the shadcn component it renders, and the names of each cva
 * function it calls. Two values of one cva axis are never on the element together.
 */
export function nameGroups(part: ShadcnPart, all: Readonly<Record<string, ShadcnPart>>, seen: ReadonlySet<ShadcnPart> = new Set()): Names[][] {
  if (seen.has(part)) return [];
  const next = new Set([...seen, part]);
  const cva = (target: ShadcnPart): Names[] => [
    { names: (target.base ?? []).filter(isName), together: true },
    ...Object.values(target.variants ?? {}).map((axis) => ({ names: Object.values(axis).flat().filter(isName), together: false })),
    { names: (target.compound ?? []).filter(isName), together: true },
  ];
  if (!part.elements) return [cva(part)];
  return part.elements.map((element) => {
    const rendered = all[element.tag];
    // Which variant values the element passes to the component it renders is not in the data, so only what that component always writes counts.
    const root = rendered ? (nameGroups(rendered, all, next)[0] ?? []).filter((names) => names.together) : [];
    return [{ names: element.tokens.filter(isName), together: true }, ...root, ...(element.calls ?? []).flatMap((name) => (all[name] ? cva(all[name]) : []))];
  });
}

export interface Input {
  readonly classes: Pick<ShadcnClasses, 'rules' | 'ruleOrder'>;
  /** Every part of every shadcn component, by name. */
  readonly parts: Readonly<Record<string, ShadcnPart>>;
  /** shadcn's name of the part to check, and the t0 part that stands in for it. */
  readonly part: string;
  readonly local: string;
  /** Each class list of the t0 part, its tokens in the order `cn()` gets them. */
  readonly sequences: readonly (readonly Written[])[];
  /** The token t0 writes for a token of shadcn's, `undefined` when it writes none. */
  readonly rewrite: (token: string) => string | undefined;
  /** Whether t0 writes nothing for a `cn-*` name, by a row of the house table. */
  readonly dropped?: (name: string) => boolean;
}

/** One token of a t0 class list. */
export interface Written {
  readonly token: string;
  /** For a token of a cva function: the function, and `base`, `compound` or `axis=value`. */
  readonly cva?: string;
  readonly segment?: string;
}

/** Whether two tokens of one class list can be on the element at once: not two values of one cva axis. */
const together = (a: Written, b: Written) => {
  if (a.cva === undefined || a.cva !== b.cva || a.segment === b.segment) return true;
  const [x, y] = [a.segment?.split('=') ?? [], b.segment?.split('=') ?? []];
  return x.length < 2 || y.length < 2 || x[0] !== y[0];
};

export function misordered(input: Input): Misordered[] {
  const part = input.parts[input.part];
  if (!part) return [];
  const index = new Map(input.classes.ruleOrder.map((name, at) => [name, at]));
  const found = new Map<string, Misordered>();
  for (const axes of nameGroups(part, input.parts)) {
    const names = axes.flatMap((axis) => axis.names.filter((name) => index.has(name) && !input.dropped?.(name)).map((name) => ({ name, axis })));
    const meets = (a: string, b: string) => a === b || (conditions(a) === conditions(b) && (covers(utility(a), utility(b)) || covers(utility(b), utility(a))));
    for (const early of names) {
      for (const loser of input.classes.rules[early.name] ?? []) {
        // The token of the last rule that sets the same property under the same conditions is the one shadcn ends with.
        const later = names
          .filter((late) => index.get(late.name)! > index.get(early.name)! && (late.axis !== early.axis || early.axis.together))
          .flatMap((late) => (input.classes.rules[late.name] ?? []).filter((token) => meets(token, loser)).map((token) => ({ token, name: late.name })))
          .sort((a, b) => index.get(a.name)! - index.get(b.name)!)
          .at(-1);
        if (!later) continue;
        const [mine, theirs] = [input.rewrite(loser), input.rewrite(later.token)];
        if (mine === undefined || mine === theirs) continue;
        for (const sequence of input.sequences) {
          // The part stands in for the element only when its list holds most of both rules.
          const has = new Set(sequence.map((entry) => entry.token));
          const holds = (name: string) => {
            const tokens = (input.classes.rules[name] ?? []).map(input.rewrite).filter((token) => token !== undefined);
            return tokens.filter((token) => has.has(token)).length * 2 > tokens.length;
          };
          if (!holds(early.name) || !holds(later.name)) continue;
          const places = (token: string | undefined) => sequence.flatMap((entry, at) => (entry.token === token ? [{ entry, at }] : []));
          for (const lost of places(mine)) {
            const all = places(theirs);
            const won = all.filter((place) => together(place.entry, lost.entry));
            // This place is another value of the winner's own cva axis, not the token of the earlier rule.
            if (won.some((place) => place.at > lost.at) || (won.length === 0 && all.length > 0)) continue;
            found.set(`${loser} ${later.token}`, { part: input.part, local: input.local, winner: later.token, winnerRule: later.name, loser, loserRule: early.name, how: won.length === 0 ? 'alone' : 'after' });
          }
        }
      }
    }
  }
  return [...found.values()];
}

export const orderLine = (entry: Misordered) =>
  `${entry.local} (shadcn ${entry.part}): shadcn ends with ${entry.winner}, because .${entry.winnerRule} comes after .${entry.loserRule} in the style, and t0 ` +
  (entry.how === 'alone' ? `writes ${entry.loser} and not ${entry.winner}` : `passes ${entry.loser} to cn() after ${entry.winner}`);
