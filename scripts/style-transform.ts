// Turns a component as it is written, with `cn-*` names, into the component of one style: each
// name gives way to the tokens of its rule in that style's file. It is the Angular twin of
// `transformStyle` in shadcn/utils (node_modules/shadcn/dist/utils/index.js), which shadcn's
// scripts/build-registry.mts runs for each base and style.
//
// What is the same as shadcn's:
//   - A name is replaced in the string it is written in, and the tokens of the names come first,
//     in the order of the names and of their rules. The string's own tokens follow.
//   - The tokens of the names are merged among themselves with tailwind-merge, so of two that set
//     one property in one state the later stays.
//   - The string's own tokens win as `twMerge(rule, own)` decides: a token of the string replaces
//     a token of the rule that sets the same property under the same variants. `override()` of
//     projects/registry/src/lib/utils.ts is the wider rule, where `border-transparent` also
//     replaces `focus-visible:border-ring`, and it is what shadcn's /create preview does, which
//     imports the style files with `layer(base)`. It is not used here, because it takes three
//     tokens from nova that t0 had before the names and that shadcn's registry ships: the
//     accordion trigger's `focus-visible:border-ring` (the literal `border-transparent`), the
//     sidebar sub menu's `group-data-[collapsible=icon]:hidden` (the literal `flex`) and the
//     questionnaire actions' `sm:min-h-8` (the literal `min-h-11`). No other token of any of the
//     eight styles is decided differently by the two rules.
//   - A name the style has no rule for leaves nothing.
// Where this differs, and why:
//   - tailwind-merge drops a line height that comes before a font size, so shadcn's output loses
//     a rule's `leading-snug` when the string has `text-sm`. Here that token is written after the
//     string's own tokens and stays, which is what t0's components had before the names.
//   - shadcn keeps five marker names in its output (`cn-menu-target`, `cn-menu-translucent`,
//     `cn-logical-sides`, `cn-rtl-flip`, `cn-font-heading`) for its CLI to rewrite when a project
//     is installed. The source here writes two of them, the hooks of the menu color, and they are
//     kept here too (KEPT): the CLI cannot rewrite them in an Angular part, so they stay classes of
//     the part, and the theme stylesheet says what they draw (`themeToCss` of packages/theme). The
//     house table of verification/class-fidelity/house.ts gives `font-heading` and
//     `rtl:rotate-180` as literals. So every other `cn-*` name is replaced, and none is left in a
//     tree.
//   - shadcn finds the strings by the shape of the React source (`cva`, `className`, `cn`,
//     `mergeProps`). Here they are the class positions K2 and K6 read
//     (verification/class-tokens/extract.ts): host bindings, template attributes, `cn()`,
//     `override()`, `cva()` and what those name, and any other plain string that holds a name,
//     such as a const another component imports. A name anywhere else stops the transform.
//   - shadcn inlines a name once per file for cva strings. Here every writing of a name is
//     replaced, because a part's lookup table may name one rule on two rows.
import ts from 'typescript';
import { twMerge } from 'tailwind-merge';

import { MENU_TARGET_CLASS, MENU_TRANSLUCENT_CLASS } from '../packages/theme/src/theme/compile';
import { extract, type Token } from '../verification/class-tokens/extract';

/**
 * The names that stay in a component as classes: the hooks of the menu color. `cn-menu-translucent`
 * has a rule in every style file, which is what a translucent menu draws and not what the part
 * draws, so it is not written out.
 */
export const KEPT: ReadonlySet<string> = new Set([MENU_TARGET_CLASS, MENU_TRANSLUCENT_CLASS]);

/** Whether a style writes the token out: every `cn-*` name but the kept ones. */
const isName = (token: string) => /^cn-[a-z0-9-]+$/.test(token) && !KEPT.has(token);
const NAME_ANYWHERE = /(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w-])/g;
const HAS_NAME = new RegExp(NAME_ANYWHERE.source);

const merge = (tokens: readonly string[]) => twMerge(tokens.join(' ')).split(' ').filter(Boolean);

/** The tokens one string of class tokens has in a style. `tokens` holds names and the string's own tokens, in order. */
export function inline(tokens: readonly string[], style: ReadonlyMap<string, readonly string[]>): string[] {
  const names = tokens.filter((token) => isName(token));
  if (names.length === 0) return [...tokens];
  const own = tokens.filter((token) => !isName(token));
  const ruled = merge([...new Set(names.flatMap((name) => style.get(name) ?? []))]);
  const ownKept = merge(own);
  const before: string[] = [];
  const after: string[] = [];
  for (const token of ruled) {
    if (own.includes(token)) continue;
    if (merge([token, ...own]).includes(token)) before.push(token);
    else {
      // Dropped in front of the string's own tokens. It stays when it can follow them and none of
      // them goes: a line height after a font size. Otherwise the string's own token wins.
      const behind = merge([...own, token]);
      if (behind.includes(token) && ownKept.every((entry) => behind.includes(entry))) after.push(token);
    }
  }
  return [...before, ...own, ...after];
}

interface Run {
  start: number;
  end: number;
  tokens: string[];
}

/** Offsets of every string and template chunk of a TypeScript file. Comments are no node, so they are left out. */
function strings(text: string, path: string): [number, number][] {
  const found: [number, number][] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) found.push([node.getStart(), node.end]);
    node.forEachChild(visit);
  };
  visit(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true));
  return found;
}

/**
 * `text`, the source of the `.ts` file at `path`, with every `cn-*` name replaced by its tokens in
 * `style`. Throws when a name is written where no class position reads it, because it would
 * reach the page as a class that no stylesheet has.
 */
export function transformStyle(text: string, path: string, style: ReadonlyMap<string, readonly string[]>): string {
  if (!text.includes('cn-')) return text;
  // Only this file: what it imports is transformed as its own file.
  const read = (file: string) => (file === path ? text : undefined);
  const extracted = extract(path, read);
  const placed: Token[] = extracted.tokens.filter((token) => token.file === path && token.start >= 0);
  const unplaced = extracted.tokens.filter((token) => token.file === path && token.start < 0 && isName(token.token));
  if (unplaced.length) throw new Error(`${path}:${unplaced[0]!.line}: ${unplaced[0]!.token} is written in a string with escapes or in a class map, where it cannot be replaced. Write it in a plain string.`);
  // A string no class position names in this file can still be one that another file imports.
  for (const loose of extracted.loose) {
    const at = Number(loose.key.slice(loose.key.lastIndexOf(':') + 1));
    if (!HAS_NAME.test(loose.text) || text.slice(at, at + loose.text.length) !== loose.text) continue;
    for (const match of loose.text.matchAll(/\S+/g)) placed.push({ file: path, token: match[0], start: at + match.index, line: loose.line, where: 'a string' });
  }
  placed.sort((a, b) => a.start - b.start);
  const runs: Run[] = [];
  let last = -1;
  for (const token of placed) {
    if (token.start < last) continue; // The same token, reached twice.
    const run = runs.at(-1);
    if (run && /^\s*$/.test(text.slice(run.end, token.start))) {
      run.tokens.push(token.token);
      run.end = token.start + token.token.length;
    } else runs.push({ start: token.start, end: token.start + token.token.length, tokens: [token.token] });
    last = token.start + token.token.length;
  }
  const inStrings = strings(text, path);
  const edits: { start: number; end: number; text: string }[] = [];
  const replaced: [number, number][] = [];
  for (const run of runs) {
    if (!run.tokens.some((token) => isName(token))) continue;
    const written = inline(run.tokens, style).join(' ');
    replaced.push([run.start, run.end]);
    edits.push({ start: run.start, end: run.end, text: written });
    // A token such as `[&_svg:not([class*='size-'])]:size-4` cannot stand in a string that `'` closes.
    let open = run.start - 1;
    while (open >= 0 && /\s/.test(text[open]!)) open--;
    const quote = text[open];
    if ((quote !== "'" && quote !== '"') || !written.includes(quote)) continue;
    const literal = inStrings.find(([from]) => from === open);
    const line = text.slice(0, run.start).split('\n').length;
    if (!literal || quote === '"' || text.slice(literal[0] + 1, literal[1] - 1).includes('"') || written.includes('"') || text[literal[1] - 1] !== "'")
      throw new Error(`${path}:${line}: the tokens of ${run.tokens.filter((token) => isName(token)).join(' ')} hold a ${quote} and cannot be written in this string. Write the names in a string of their own, in a const or an argument of cn().`);
    edits.push({ start: literal[0], end: literal[0] + 1, text: '"' }, { start: literal[1] - 1, end: literal[1], text: '"' });
  }
  let result = text;
  for (const edit of edits.sort((a, b) => b.start - a.start)) result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  for (const match of text.matchAll(NAME_ANYWHERE)) {
    const inside = (ranges: readonly [number, number][]) => ranges.some(([from, to]) => match.index >= from && match.index < to);
    if (KEPT.has(match[0]) || inside(replaced) || !inside(inStrings)) continue;
    const line = text.slice(0, match.index).split('\n').length;
    throw new Error(`${path}:${line}: ${match[0]} is written where no class position reads it, so no style can replace it. Write it in a class list: a host or template class, or an argument of cn(), override() or cva().`);
  }
  return result;
}
