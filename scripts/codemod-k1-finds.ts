// One-time codemod, the third of the `cn-*` conversion: moves the `find` and `replace` of every
// mutation of K1 (verification/text-contrast/model/*.ts and READER_MUTATIONS of model.ts) from the
// text a component had before the conversion to the text of the nova tree, which K1 reads now.
//
// A mutation breaks a class string by text. The tree holds the same tokens per part as the source
// had (scripts/style-invariant.test.ts), in another order. So for each mutation whose `find` the
// tree file lacks, this:
//   1. finds the text in the file as it was, and reads which tokens the mutation takes out of one
//      class string and which it puts in;
//   2. finds the class string of the tree file that holds those tokens and most of the others;
//   3. writes a `find` that runs from the first token taken out to the last, widened until it
//      occurs once in the file, and the `replace` that makes the same change.
// A mutation it cannot move this way is printed, for a hand.
//
//   pnpm exec tsx scripts/codemod-k1-finds.ts --before <checkout of the commit before the conversion> [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import { load } from '../verification/text-contrast/check';
import { READER_MUTATIONS, type Mutation } from '../verification/text-contrast/model';
import { SOURCE_UI_DIR, UI_DIR } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const QUOTE = /['"`]/;
const isToken = (char: string | undefined) => char !== undefined && !/\s/.test(char) && !QUOTE.test(char);

/** The string around `at`: from the quote before it to the quote after it, both left out. */
function literalAt(text: string, at: number): { start: number; end: number } {
  let start = at;
  while (start > 0 && !QUOTE.test(text[start - 1]!)) start--;
  let end = at;
  while (end < text.length && !QUOTE.test(text[end]!)) end++;
  return { start, end };
}
const tokensOf = (text: string) => text.split(/\s+/).filter(Boolean);
const count = (text: string, find: string) => text.split(find).length - 1;

interface Moved {
  readonly find: string;
  readonly replace: string;
}

function move(mutation: Mutation, before: string, tree: string): Moved | string {
  if (count(before, mutation.find) !== 1) return `its find text occurs ${count(before, mutation.find)} times in the file as it was`;
  const at = before.indexOf(mutation.find);
  const { find, replace } = mutation;
  let head = 0;
  while (head < find.length && head < replace.length && find[head] === replace[head]) head++;
  let tail = 0;
  while (tail < find.length - head && tail < replace.length - head && find[find.length - 1 - tail] === replace[replace.length - 1 - tail]) tail++;
  // The change in the file as it was and as the mutation leaves it, widened to whole tokens.
  const after = before.slice(0, at) + replace + before.slice(at + find.length);
  let [from, to, toAfter] = [at + head, at + find.length - tail, at + replace.length - tail];
  while (isToken(before[from - 1])) from--;
  while (isToken(before[to]) && to > from) (to++, toAfter++);
  while (isToken(after[toAfter]) && isToken(before[to])) (to++, toAfter++);
  const removed = tokensOf(before.slice(from, to));
  const added = tokensOf(after.slice(from, toAfter));
  if (/['"`]/.test(before.slice(from, to)) || /['"`]/.test(after.slice(from, toAfter))) return 'it changes more than the tokens of one class string';
  const old = literalAt(before, from);
  const oldTokens = tokensOf(before.slice(old.start, old.end));
  const oldBefore = tokensOf(before.slice(old.start, from)).at(-1);
  const oldAfter = tokensOf(before.slice(to, old.end))[0];
  const anchor = removed[0] ?? oldBefore ?? oldAfter;
  if (anchor === undefined) return 'it changes an empty class string';

  // The class string of the tree file that holds the anchor and shares the most tokens.
  let best: { start: number; end: number; score: number } | undefined;
  let tied = false;
  for (let index = tree.indexOf(anchor); index >= 0; index = tree.indexOf(anchor, index + 1)) {
    if (isToken(tree[index - 1]) || isToken(tree[index + anchor.length])) continue;
    const here = literalAt(tree, index);
    if (best && here.start === best.start) continue;
    const tokens = new Set(tokensOf(tree.slice(here.start, here.end)));
    if (removed.some((token) => !tokens.has(token))) continue;
    const shared = oldTokens.filter((token) => tokens.has(token)).length;
    const score = shared / new Set([...oldTokens, ...tokens]).size;
    if (!best || score > best.score) (best = { ...here, score }), (tied = false);
    else if (score === best.score) tied = true;
  }
  if (!best) return `no class string of the tree file holds ${[anchor, ...removed].join(' ')}`;
  if (tied) return 'two class strings of the tree file fit it equally';
  if (best.score < 0.4) return `the class string of the tree file that fits best shares ${Math.round(best.score * 100)}% of its tokens`;

  // Token positions of that string.
  const places: { token: string; start: number; end: number }[] = [];
  for (const match of tree.slice(best.start, best.end).matchAll(/\S+/g)) places.push({ token: match[0], start: best.start + match.index, end: best.start + match.index + match[0].length });
  const indexOf = (token: string) => places.findIndex((place) => place.token === token);
  let first: number;
  let last: number;
  let body: string;
  if (removed.length) {
    const indices = removed.map(indexOf);
    [first, last] = [Math.min(...indices), Math.max(...indices)];
    const kept = places.slice(first, last + 1).filter((place) => !removed.includes(place.token)).map((place) => place.token);
    body = [...added, ...kept].join(' ');
  } else {
    const side = oldBefore !== undefined && indexOf(oldBefore) >= 0 ? 'after' : 'before';
    const index = indexOf(side === 'after' ? oldBefore! : anchor);
    if (index < 0) return `the class string of the tree file lacks ${anchor}`;
    [first, last] = [index, index];
    body = side === 'after' ? [places[index]!.token, ...added].join(' ') : [...added, places[index]!.token].join(' ');
  }
  // Widen by whole tokens, then to the quotes and the line, until the text occurs once.
  let [start, end] = [places[first]!.start, places[last]!.end];
  const text = () => tree.slice(start, end);
  while (count(tree, text()) !== 1) {
    if (last < places.length - 1) end = places[++last]!.end;
    else if (first > 0) start = places[--first]!.start;
    else if (start > best.start - 1 || end < best.end + 1) [start, end] = [best.start - 1, best.end + 1];
    else if (tree[start - 1] !== '\n' && start > 0) start--;
    else return 'no text around the change occurs once in the tree file';
  }
  const inner = { start: places[first]!.start, end: places[last]!.end };
  const original = tree.slice(Math.min(start, inner.start), Math.max(end, inner.end));
  // `body` stands for the tokens from the first one taken out to the last. Put the widening around it.
  const core = removed.length
    ? { start: places[Math.min(...removed.map(indexOf))]!.start, end: places[Math.max(...removed.map(indexOf))]!.end }
    : { start: places[indexOf(body.split(' ').find((token) => !added.includes(token))!)]!.start, end: places[indexOf(body.split(' ').find((token) => !added.includes(token))!)]!.end };
  const changed = (tree.slice(start, core.start) + body + tree.slice(core.end, end)).replace(/ {2,}/g, ' ').replace(/(['"`]) /, '$1').replace(/ (['"`])/, '$1');
  void original;
  return { find: text(), replace: changed };
}

/** The source text of a string literal that holds `value`. */
function quoted(value: string): string {
  if (!value.includes("'") && !value.includes('\n') && !value.includes('\\')) return `'${value}'`;
  if (!value.includes('"') && !value.includes('\n') && !value.includes('\\')) return `"${value}"`;
  return `\`${value.replaceAll('\\', '\\\\').replaceAll('`', '\\`').replaceAll('${', '\\${')}\``;
}

/** `text` with the one string literal that holds `value` after `from` holding `next` instead. */
function rewrite(text: string, path: string, from: number, value: string, next: string): string | undefined {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  let found: ts.Node | undefined;
  const visit = (node: ts.Node) => {
    if (!found && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text === value && node.getStart() >= from) found = node;
    node.forEachChild(visit);
  };
  visit(source);
  return found ? text.slice(0, found.getStart()) + quoted(next) + text.slice(found.getEnd()) : undefined;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const beforeRoot = args.includes('--before') ? args[args.indexOf('--before') + 1] : undefined;
  if (!beforeRoot) {
    console.log('Give --before <checkout of the commit before the conversion>.');
    return 2;
  }
  const write = args.includes('--write');
  const fragments = await load();
  const cases: { owner: string; model: string; mutation: Mutation }[] = [
    ...fragments.flatMap((fragment) => fragment.mutations.map((mutation) => ({ owner: fragment.name, model: `verification/text-contrast/model/${fragment.name}.ts`, mutation }))),
    ...READER_MUTATIONS.map((mutation) => ({ owner: 'reader', model: 'verification/text-contrast/model.ts', mutation })),
  ];
  const texts = new Map<string, string>();
  const model = (path: string) => texts.get(path) ?? (texts.set(path, readFileSync(join(ROOT, path), 'utf8')), texts.get(path)!);
  let [fits, moved, left] = [0, 0, 0];
  for (const { owner, model: path, mutation } of cases) {
    const tree = readFileSync(join(ROOT, UI_DIR, mutation.file), 'utf8');
    if (count(tree, mutation.find) === 1) {
      fits++;
      continue;
    }
    let before: string;
    try {
      before = readFileSync(join(beforeRoot, SOURCE_UI_DIR, mutation.file), 'utf8');
    } catch {
      before = '';
    }
    const result = move(mutation, before, tree);
    const text = model(path);
    const name = text.indexOf(mutation.name);
    const done =
      typeof result === 'string'
        ? result
        : (() => {
            const first = rewrite(text, path, Math.max(name, 0), mutation.find, result.find);
            if (first === undefined) return 'its find is not one string literal of the model file';
            const second = rewrite(first, path, Math.max(name, 0), mutation.replace, result.replace);
            if (second === undefined) return 'its replace is not one string literal of the model file';
            texts.set(path, second);
            return undefined;
          })();
    if (done === undefined) {
      moved++;
      if (args.includes('--verbose')) console.log(`MOVED ${owner}: ${mutation.name}\n  find    ${(result as Moved).find}\n  replace ${(result as Moved).replace}`);
    } else {
      left++;
      console.log(`LEFT ${owner}: ${mutation.name} (${mutation.file}): ${done}\n  find    ${mutation.find}\n  replace ${mutation.replace}`);
    }
  }
  if (write) for (const [path, text] of texts) writeFileSync(join(ROOT, path), text);
  console.log(`${fits} mutations fit the tree as they are, ${moved} are moved, ${left} are left for a hand.${write ? '' : ' Nothing written. Pass --write.'}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void main().then((code) => process.exit(code));
