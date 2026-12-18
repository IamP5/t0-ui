// One-time codemod: rewrites projects/registry/src/ui so that each part names its look with
// shadcn's `cn-*` names, as registry/bases/ui-sdk/ui/<x>.tsx does, and keeps as literals only
// what shadcn writes as literals and what t0 adds for structure. It ran once, for the commit that
// introduced the style files. It is kept as the record of how the source and
// projects/registry/style-patches.json were derived, and it reads the source as it was before
// that commit, so running it again on the converted source finds nothing to do.
//
//   pnpm exec tsx scripts/codemod-cn-names.ts --clone <path to apps/v4>            report only
//   pnpm exec tsx scripts/codemod-cn-names.ts --clone <path to apps/v4> --write    rewrite the sources and write the patch drafts
//
// How it decides, per string of class tokens ("literal") of a component:
//   - K6's own reading pairs each local part with shadcn's part and says, for each token shadcn's
//     part ends up with, whether it comes from a `cn-*` name's nova rule or from a literal.
//   - A token of a local literal is dropped when, in every part of the folder that reaches the
//     literal, it comes from a name's rule and from no literal of shadcn's.
//   - Each name goes at the front of the literal that only its part reaches and that held most of
//     the name's tokens.
//   - What a name's nova rule has and the part did not write, and what a `classDifferences` row
//     says t0 writes in its place, becomes an entry of the patch file for that name.
// Everything it cannot place is printed for a person to finish.
//
// What a person finished after the run, in the same commit:
//   - a name on the element shadcn writes it on, where the codemod put the names of two elements
//     in one string: the trigger and its chevron in combobox, the row and its indicator in
//     menubar, context-menu and dropdown-menu, the select and its chevron in native-select, the
//     container and the table in table;
//   - a name for each part that shares a const with another, as an argument of its own to cn();
//   - the names that no nova rule gave a token to, so no string held them: `cn-calendar-caption`,
//     `cn-code-block-copy-button`, `cn-input-group-button-size-sm`;
//   - the patch drafts, reviewed into projects/registry/style-patches.json: drafts that named
//     layout and not look were deleted, and values of look that a string still held went into
//     patches (the end radius of a button group, the active slot of input-otp, the disabled label);
//   - the `classDifferences` rows, with scripts/codemod-cn-rows.ts, and the mutations of K1, with
//     scripts/codemod-k1-finds.ts.
// It reads K6 as it compared before that commit, with every name written out, so it is a record
// and not a tool to run again.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { type ShadcnPart } from './gen-shadcn-classes';
import { loadContext } from '../verification/class-fidelity/check';
import { readRows, type Row } from '../verification/class-fidelity/compare';
import { HOUSE, type HouseRow } from '../verification/class-fidelity/house';
import { extractUnits, type Token, type Unit } from '../verification/class-tokens/extract';
import { SHADCN_STYLES, createStyleMap, housedRule } from './styles';
import { standIn } from './verify';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UI_DIR = 'projects/registry/src/ui';
const NAME = /^cn-[a-z0-9-]+$/;
/** Where --write puts the patch entries it derived, for a person to review into style-patches.json. */
const DRAFTS_PATH = 'scripts/.generated/style-patch-drafts.json';

const read = (path: string) => {
  const full = join(ROOT, path);
  return existsSync(full) && statSync(full).isFile() ? readFileSync(full, 'utf8') : undefined;
};

/** One token shadcn's element ends up with, after the house table, and where it comes from. */
interface Wanted {
  readonly token: string;
  /** The `cn-*` name whose rule gives it, `null` for a literal of shadcn's. */
  readonly name: string | null;
}

/** `housed` of compare.ts, keeping for each token the name that gave it. */
export function expandWithOrigin(written: readonly string[], rules: Readonly<Record<string, readonly string[]>>, ours: ReadonlySet<string>, house: readonly HouseRow[] = HOUSE): Wanted[] {
  const rewrite = (token: string, part: readonly string[], kept = false): string[] | undefined => {
    let result: string[] | undefined;
    for (const row of house) {
      if (!row.always && (kept || result !== undefined)) continue;
      const turned = (result ?? [token]).map((entry) => row.rewrite(entry, part));
      if (turned.every((entry) => entry === undefined)) continue;
      result = (result ?? [token]).flatMap((entry, index) => {
        const next = turned[index];
        return next === undefined ? [entry] : next === null ? [] : typeof next === 'string' ? [next] : next;
      });
    }
    return result;
  };
  const expanded: Wanted[] = written.flatMap((token): Wanted[] => {
    if (!NAME.test(token)) return [{ token, name: null }];
    const byHouse = rewrite(token, written);
    if (byHouse !== undefined) return byHouse.map((entry) => ({ token: entry, name: null }));
    return (rules[token] ?? []).map((entry) => ({ token: entry, name: token }));
  });
  const all = expanded.map((entry) => entry.token);
  const out: Wanted[] = [];
  const seen = new Set<string>();
  for (const entry of expanded) {
    const same = rewrite(entry.token, all, true) ?? [entry.token];
    const final = same.every((token) => ours.has(token)) ? same : (rewrite(entry.token, all) ?? [entry.token]);
    for (const token of final) {
      const key = `${entry.name ?? ''}\n${token}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ token, name: entry.name });
    }
  }
  return out;
}

function shadcnSegments(part: ShadcnPart): Record<string, readonly (readonly string[])[]> {
  if (part.elements) return { '': part.elements.map((element) => element.tokens) };
  const segments: Record<string, readonly (readonly string[])[]> = { base: [part.base ?? []] };
  for (const [axis, values] of Object.entries(part.variants ?? {})) {
    for (const [value, tokens] of Object.entries(values)) segments[`${axis}=${value}`] = [tokens];
  }
  if (part.compound) segments['compound'] = [part.compound];
  return segments;
}

/** One part or cva segment of a folder, with what shadcn wants there. */
interface Use {
  readonly key: string;
  readonly folder: string;
  readonly unit: string;
  readonly segment: string;
  /** shadcn's names of the part. */
  readonly part: string;
  readonly tokens: readonly Token[];
  /** One entry per element of shadcn's: its names in order, and its wanted tokens. */
  readonly elements: readonly { readonly names: readonly string[]; readonly wanted: readonly Wanted[] }[];
  readonly rows: readonly Row[];
}

interface Literal {
  readonly id: string;
  readonly file: string;
  readonly start: number;
  end: number;
  readonly tokens: Token[];
  /** The uses of the literal's own folder that reach it. */
  readonly homes: Set<string>;
}

export interface PatchDraft {
  readonly name: string;
  readonly remove: string[];
  readonly add: string[];
  readonly why: string;
  readonly from: string;
}

const tokenKey = (token: Token) => `${token.file}:${token.start}`;

function main(): number {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const verbose = args.includes('--verbose');
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : undefined;
  const context = loadContext();
  const rules = context.classes.rules;
  const noRule = new Set(context.classes.noRule);

  const uses: Use[] = [];
  const texts = new Map<string, string>();
  const text = (file: string) => texts.get(file) ?? (texts.set(file, read(file)!), texts.get(file)!);

  for (const local of context.locals) {
    const folder = local.folder;
    const ported = context.ported(folder);
    if (ported.length === 0) continue;
    const cvaUnit = (file: string) => {
      const owner = new RegExp(`^${UI_DIR}/([^/]+)/[^/]+\\.ts$`).exec(file)?.[1];
      return owner !== undefined && (owner === folder || context.ported(owner).length > 0);
    };
    const files = readdirSync(join(ROOT, UI_DIR, folder))
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.endsWith('.d.ts'))
      .sort()
      .map((file) => `${UI_DIR}/${folder}/${file}`);
    const units: Unit[] = files.flatMap((path) => extractUnits(path, read, { cvaUnit }));
    const parts: Record<string, ShadcnPart> = Object.assign({}, ...ported.map((name) => context.classes.components[name]?.parts ?? {}));
    const names = new Set(units.filter((unit) => unit.kind !== 'loose').map((unit) => unit.name));
    const metaText = read(`${UI_DIR}/${folder}/${folder}.meta.json`);
    const { rows } = readRows(metaText === undefined ? undefined : (JSON.parse(metaText) as { classDifferences?: unknown }).classDifferences);

    const paired = new Map<string, string[]>();
    for (const name of Object.keys(parts)) {
      const stand = standIn(name, local, names);
      if (stand !== undefined && units.some((unit) => unit.name === stand)) paired.set(stand, [...(paired.get(stand) ?? []), name]);
    }
    for (const unit of units) {
      const shadcnNames = paired.get(unit.name) ?? [];
      let theirs: Record<string, readonly (readonly string[])[]> = {};
      for (const name of shadcnNames) for (const [segment, lists] of Object.entries(shadcnSegments(parts[name]!))) theirs[segment] = [...(theirs[segment] ?? []), ...lists];
      let ours: Record<string, readonly Token[]> = unit.segments;
      if (shadcnNames.length && '' in theirs !== '' in ours) {
        theirs = { '': Object.values(theirs).flat() };
        ours = { '': Object.values(ours).flat() };
      }
      const part = shadcnNames.join(' + ') || unit.name;
      for (const segment of new Set([...Object.keys(theirs), ...Object.keys(ours)])) {
        const tokens = ours[segment] ?? [];
        const mine = new Set(tokens.map((token) => token.token));
        const elements = (theirs[segment] ?? []).map((list) => ({ names: list.filter((token) => NAME.test(token)), wanted: expandWithOrigin(list, rules, mine) }));
        const applies = rows.filter((row) => {
          const named = typeof row.part === 'string' ? [row.part] : row.part;
          return named.some((name) => name === '*' || shadcnNames.includes(name) || unit.name === name) && (row.variant === undefined || row.variant === segment);
        });
        uses.push({ key: `${folder}/${unit.name}/${segment}`, folder, unit: unit.name, segment, part, tokens, elements, rows: applies });
      }
    }
  }

  // ---- Literals: runs of tokens with only white space between them -------------------------
  const byKey = new Map<string, Token>();
  for (const use of uses) for (const token of use.tokens) if (token.start >= 0) byKey.set(tokenKey(token), token);
  const sorted = [...byKey.values()].sort((a, b) => (a.file === b.file ? a.start - b.start : a.file.localeCompare(b.file)));
  const literals: Literal[] = [];
  const literalOf = new Map<string, Literal>();
  for (const token of sorted) {
    const last = literals.at(-1);
    if (last && last.file === token.file && /^\s*$/.test(text(token.file).slice(last.end, token.start))) {
      last.tokens.push(token);
      last.end = token.start + token.token.length;
    } else literals.push({ id: `${token.file}:${token.start}`, file: token.file, start: token.start, end: token.start + token.token.length, tokens: [token], homes: new Set() });
    literalOf.set(tokenKey(token), literals.at(-1)!);
  }
  const folderOf = (file: string) => new RegExp(`^${UI_DIR}/([^/]+)/`).exec(file)?.[1];
  const useOf = new Map(uses.map((use) => [use.key, use]));
  const reach = new Map<string, Set<string>>();
  for (const use of uses) {
    for (const token of use.tokens) {
      const literal = token.start >= 0 ? literalOf.get(tokenKey(token)) : undefined;
      if (!literal) continue;
      (reach.get(literal.id) ?? reach.set(literal.id, new Set()).get(literal.id)!).add(use.key);
      if (folderOf(literal.file) === use.folder) literal.homes.add(use.key);
    }
  }

  // ---- What each use takes from names ------------------------------------------------------
  const clone = args.includes('--clone') ? args[args.indexOf('--clone') + 1] : undefined;
  if (!clone || !existsSync(join(clone, 'registry/styles/style-nova.css'))) {
    console.log('Give --clone <path to shadcn-ui/ui apps/v4>: the patches are written against its style-nova.css.');
    return 2;
  }
  const styleMaps = new Map(SHADCN_STYLES.map((style) => [style, createStyleMap(readFileSync(join(clone, `registry/styles/style-${style}.css`), 'utf8'))]));
  const nova = styleMaps.get('nova')!;
  /** A name no style has a rule for draws nothing in any of them, so no part writes it. */
  const drawn = (name: string) => [...styleMaps.values()].some((map) => map.has(name));
  const byHouse = (name: string, element: readonly string[]) => HOUSE.some((row) => row.rewrite(name, element) !== undefined);

  const problems: string[] = [];
  /** use key -> token -> the names that give it there, when no literal of shadcn's does. */
  const fromName = new Map<string, Map<string, Set<string>>>();
  const fromLiteral = new Map<string, Set<string>>();
  for (const use of uses) {
    const names = new Map<string, Set<string>>();
    const lits = new Set<string>();
    for (const element of use.elements) for (const wanted of element.wanted) if (wanted.name === null) lits.add(wanted.token);
    for (const element of use.elements) {
      // A token shadcn writes on the element itself is the element's own, whatever its names give.
      const own = new Set(element.wanted.filter((wanted) => wanted.name === null).map((wanted) => wanted.token));
      for (const wanted of element.wanted) {
        if (wanted.name === null || own.has(wanted.token)) continue;
        (names.get(wanted.token) ?? names.set(wanted.token, new Set()).get(wanted.token)!).add(wanted.name);
      }
    }
    fromLiteral.set(use.key, lits);
    fromName.set(use.key, names);
  }

  // ---- Where each name goes ----------------------------------------------------------------
  const placed = new Map<string, string[]>();
  /** `use key\nname` -> the literal the name goes in. */
  const homeOf = new Map<string, Literal>();
  /** `use key\nliteral\ntoken`: the literal holds an element of shadcn's that writes the token itself. */
  const ownIn = new Set<string>();
  /** `use key\nliteral\ntoken`: a name that gives the token goes in the literal. */
  const givenIn = new Set<string>();
  for (const use of uses) {
    const mineLiterals = [...new Set(use.tokens.filter((token) => token.start >= 0).map((token) => literalOf.get(tokenKey(token))!))];
    const exclusive = mineLiterals.filter((literal) => literal.homes.size === 1 && literal.homes.has(use.key));
    for (const element of use.elements) {
      const literalTokens = new Set(element.wanted.filter((wanted) => wanted.name === null).map((wanted) => wanted.token));
      const all = new Set(element.wanted.map((wanted) => wanted.token));
      const whole = (literal: Literal) => literal.tokens.filter((token) => all.has(token.token)).length;
      const elementHome = [...mineLiterals].sort((a, b) => whole(b) - whole(a))[0];
      if (elementHome && whole(elementHome) > 0) for (const token of literalTokens) ownIn.add(`${use.key}\n${elementHome.id}\n${token}`);
      for (const name of element.names) {
        if (byHouse(name, element.names) || !drawn(name)) continue;
        const ruleTokens = new Set(element.wanted.filter((wanted) => wanted.name === name).map((wanted) => wanted.token));
        const score = (literal: Literal) => literal.tokens.filter((token) => ruleTokens.has(token.token)).length * 100 + literal.tokens.filter((token) => literalTokens.has(token.token)).length;
        const best = [...exclusive].sort((a, b) => score(b) - score(a))[0];
        if (!best || (score(best) === 0 && exclusive.length > 1)) {
          if (noRule.has(name)) problems.push(`NO-RULE ${use.key}: ${name} has no rule in nova and no literal of the part is clearly its element`);
          else problems.push(`HOMELESS ${use.key}: ${name} (${[...ruleTokens].length} tokens) has no literal that only this part reaches${exclusive.length ? ` among ${exclusive.length}` : ''}`);
          continue;
        }
        placed.set(best.id, [...(placed.get(best.id) ?? []), name]);
        homeOf.set(`${use.key}\n${name}`, best);
        for (const token of ruleTokens) if (!literalTokens.has(token)) givenIn.add(`${use.key}\n${best.id}\n${token}`);
      }
    }
  }

  // ---- What a row says t0 writes in place of a rule's tokens ---------------------------------
  /** name -> what each use writes for it. */
  const written = new Map<string, { use: string; tokens: Set<string> }[]>();
  const added = new Map<string, { tokens: string[]; why: string; use: string; remove: string[] }[]>();
  const addedIn = new Set<string>();
  for (const use of uses) {
    const mine = new Set(use.tokens.map((token) => token.token));
    const names = fromName.get(use.key)!;
    const lits = fromLiteral.get(use.key)!;
    // A row whose shadcn side is all of one name's rule, and whose t0 side sits in the literal the
    // name goes in: t0's side is what t0 writes for that name. Anywhere else it stays a literal.
    for (const row of use.rows) {
      if (row.shadcn.length === 0 || row.t0.length === 0) continue;
      const givers = row.shadcn.map((token) => names.get(token));
      if (givers.some((set) => set === undefined)) continue;
      const common = [...givers[0]!].filter((name) => givers.every((set) => set!.has(name)));
      const home = common.length === 1 ? homeOf.get(`${use.key}\n${common[0]}`) : undefined;
      if (!home || !row.t0.every((token) => home.tokens.some((entry) => entry.token === token))) {
        problems.push(`ROW ${use.key}: shadcn ${row.shadcn.join(' ')} comes from ${[...new Set(givers.flatMap((set) => [...set!]))].join(', ')}, and t0 ${row.t0.join(' ')} stays a literal`);
        continue;
      }
      const name = common[0]!;
      (added.get(name) ?? added.set(name, []).get(name)!).push({ tokens: [...row.t0], why: row.reason, use: use.key, remove: [...row.shadcn] });
      for (const token of row.t0) addedIn.add(`${use.key}\n${home.id}\n${token}`);
      for (const token of row.t0) (names.get(token) ?? names.set(token, new Set()).get(token)!).add(name);
    }
    for (const element of use.elements) {
      for (const name of element.names) {
        if (!(name in rules) || byHouse(name, element.names)) continue;
        const tokens = new Set<string>();
        for (const [token, givers] of names) if (givers.has(name) && mine.has(token)) tokens.add(token);
        for (const wanted of element.wanted) if (wanted.name === name && lits.has(wanted.token) && mine.has(wanted.token)) tokens.add(wanted.token);
        (written.get(name) ?? written.set(name, []).get(name)!).push({ use: use.key, tokens });
      }
    }
  }

  // ---- Which tokens leave which literal ----------------------------------------------------
  const dropped = new Set<string>();
  for (const literal of literals) {
    if (literal.homes.size === 0) continue;
    for (const token of literal.tokens) {
      const kinds = [...literal.homes].map((key) => {
        const [given, own] = [fromName.get(key)!.has(token.token), fromLiteral.get(key)!.has(token.token)];
        // A token that one element of shadcn's writes itself and that a name gives another: the
        // literal's copy belongs to whichever of the two sits in this literal.
        if (given && own) return ownIn.has(`${key}\n${literal.id}\n${token.token}`) ? 'literal' : givenIn.has(`${key}\n${literal.id}\n${token.token}`) || addedIn.has(`${key}\n${literal.id}\n${token.token}`) ? 'name' : 'literal';
        return given ? 'name' : own ? 'literal' : 'own';
      });
      if (kinds.every((kind) => kind === 'name')) dropped.add(tokenKey(token));
      else if (kinds.includes('name'))
        problems.push(`SHARED ${literal.file}:${token.line} ${token.token}: from a name in ${[...literal.homes].filter((_, index) => kinds[index] === 'name').map((key) => key.split('/').slice(1).join('/')).join(', ')}, not in ${[...literal.homes].filter((_, index) => kinds[index] !== 'name').map((key) => `${key.split('/').slice(1).join('/')} (${kinds[[...literal.homes].indexOf(key)]})`).join(', ')}`);
    }
  }

  // ---- Patches -----------------------------------------------------------------------------
  const drafts: PatchDraft[] = [];
  for (const [name, list] of [...written].sort((a, b) => a[0].localeCompare(b[0]))) {
    const sets = list.map((entry) => [...entry.tokens].sort().join(' '));
    if (new Set(sets).size > 1) problems.push(`DIFFERS ${name}: ${list.map((entry) => `${entry.use} writes ${[...entry.tokens].sort().join(' ')}`).join('; ')}`);
    // What every use writes for the name is what its rule must give.
    const ours = new Set(list.flatMap((entry) => [...entry.tokens]));
    const theirs = housedRule(nova.get(name) ?? []);
    const ported = housedRule(rules[name] ?? []);
    let remove = theirs.filter((token) => !ours.has(token));
    let add = [...ours].filter((token) => !theirs.includes(token));
    const take = (entry: Omit<PatchDraft, 'name'>) => {
      const [removed, addedHere] = [entry.remove.filter((token) => remove.includes(token)), entry.add.filter((token) => add.includes(token))];
      if (removed.length + addedHere.length === 0) return;
      drafts.push({ name, remove: removed, add: addedHere, why: entry.why, from: entry.from });
      remove = remove.filter((token) => !removed.includes(token));
      add = add.filter((token) => !addedHere.includes(token));
    };
    for (const entry of added.get(name) ?? []) take({ remove: entry.remove, add: entry.tokens, why: entry.why, from: `row of ${entry.use}` });
    for (const entry of list) {
      const use = useOf.get(entry.use)!;
      const names = fromName.get(use.key)!;
      for (const row of use.rows) {
        const mineOf = row.shadcn.filter((token) => names.get(token)?.has(name));
        if (mineOf.length) take({ remove: mineOf, add: [], why: row.reason, from: `row of ${use.key}` });
      }
    }
    // What shadcn changed in the rule after the commit the components were ported from.
    const drift = { remove: remove.filter((token) => !ported.includes(token)), add: add.filter((token) => ported.includes(token)) };
    if (drift.remove.length + drift.add.length) take({ ...drift, why: `shadcn changed this rule after ${context.classes.source.replace(/,.*/, '')}, the commit the components were ported from. The rule stays as it was at that commit until the change is ported.`, from: 'drift' });
    // A token the part writes as shadcn does, where the house table would rewrite it.
    for (const token of [...add]) {
      const turned = housedRule([token]);
      if (turned.length === 1 && remove.includes(turned[0]!)) take({ remove: [turned[0]!], add: [token], why: `TODO kept: the part writes ${token} as shadcn does`, from: 'kept' });
    }
    if (remove.length + add.length) {
      drafts.push({ name, remove, add, why: 'TODO', from: 'unexplained' });
      problems.push(`UNEXPLAINED ${name}: the rule has ${remove.join(' ') || '(nothing more)'}, and ${list.map((entry) => entry.use).join(', ')} ${add.length ? `writes ${add.join(' ')}` : 'does not write it'}`);
    }
  }

  // ---- Edits -------------------------------------------------------------------------------
  const edits = new Map<string, { start: number; end: number; text: string }[]>();
  for (const literal of literals) {
    const names = placed.get(literal.id) ?? [];
    const kept = literal.tokens.filter((token) => !dropped.has(tokenKey(token)));
    if (names.length === 0 && kept.length === literal.tokens.length) continue;
    const next = [...new Set(names), ...kept.map((token) => token.token)].join(' ');
    if (next === '') problems.push(`EMPTY ${literal.file}:${literal.tokens[0]!.line}: every token of the literal leaves and no name takes its place`);
    (edits.get(literal.file) ?? edits.set(literal.file, []).get(literal.file)!).push({ start: literal.start, end: literal.end, text: next });
  }

  // ---- Report ------------------------------------------------------------------------------
  const count = (prefix: string) => problems.filter((line) => line.startsWith(prefix)).length;
  for (const line of problems) if (only === undefined || line.includes(`${only}/`) || verbose) console.log(line);
  console.log(`\n${uses.length} parts and variant values, ${literals.length} literals, ${dropped.size} of ${sorted.length} tokens leave, ${[...placed.values()].flat().length} names placed, ${drafts.length} patch drafts.`);
  console.log(['SHARED', 'HOMELESS', 'NO-RULE', 'ROW', 'DIFFERS', 'UNEXPLAINED', 'EMPTY'].map((kind) => `${kind} ${count(kind)}`).join(', '));
  if (args.includes('--drafts')) console.log(JSON.stringify(drafts, null, 1));
  if (!write) {
    console.log('Nothing written. Pass --write to rewrite the sources and to write the patch drafts.');
    return 0;
  }
  for (const [file, list] of edits) {
    let next = text(file);
    for (const edit of [...list].sort((a, b) => b.start - a.start)) next = next.slice(0, edit.start) + edit.text + next.slice(edit.end);
    writeFileSync(join(ROOT, file), next);
  }
  writeFileSync(join(ROOT, DRAFTS_PATH), `${JSON.stringify(drafts, null, 2)}\n`);
  console.log(`rewrote ${edits.size} files and wrote ${drafts.length} patch drafts to ${DRAFTS_PATH}.`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
