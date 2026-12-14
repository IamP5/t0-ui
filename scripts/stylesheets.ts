// Checks the two stylesheets of a docs build: styles-<hash>.css, which the build counts in the
// initial bundle, and content.css, which it does not.
//
//   pnpm exec tsx scripts/stylesheets.ts <browser folder>   check a build, such as dist/docs/browser
//
// scripts/initial-chunk.test.ts runs the same check in `pnpm test`, on the build it makes.
//
// The shell sheet holds what the shell draws before a route loads, and the content sheet holds
// every rule, those of the shell sheet among them. Three things keep that true:
//   - index.html links the content sheet after the shell sheet. Of two rules with the same weight
//     the later one wins, so in the other order a shell `hidden` beats a page's `md:flex`.
//   - Every class with a rule in the shell sheet has one in the content sheet. A class the content
//     sheet lacks would be drawn from a file that reads only the shell's sources.
//   - The content sheet stays under CONTENT_LIMIT. The initial budget of angular.json no longer
//     counts it, so this is the only limit on the CSS a page downloads.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

/**
 * Bytes, before compression. The limit was 400,000 until the motion layer, whose first 21
 * components and 25 upgrades took the sheet from 391,073 to 498,390 bytes, which is 51 kB as Brotli.
 * The rest of the layer should end near 600,000 bytes and 60 kB. Two sheets would cost more than
 * they save: for the later of two rules to win as it does now, the second sheet would have to repeat
 * the first, so a page of a new component would load both. It is a ceiling and not a budget to fill.
 */
export const CONTENT_LIMIT = 640_000;

const SHELL = /^styles-[A-Z0-9]{8}\.css$/;
/** As the build names it, or as scripts/stage-public-build.ts renames it for a deploy. */
const CONTENT = /^content(?:-[A-Z0-9]{8})?\.css$/;

export interface Sheets {
  readonly index: string;
  readonly shell: string;
  readonly content: string;
}

/** The stylesheets index.html links, each once, in document order. The build writes each link twice, the second in a <noscript>. */
export function stylesheetLinks(html: string): string[] {
  const links = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)].map(([link]) => /\bhref="([^"]*)"/.exec(link)?.[1] ?? '');
  return [...new Set(links)];
}

export function readSheets(browser: string): Sheets {
  const index = readFileSync(join(browser, 'index.html'), 'utf8');
  const named = (pattern: RegExp, what: string) => {
    const name = readdirSync(browser).find((file) => pattern.test(file));
    if (!name) throw new Error(`${browser} has no ${what}.`);
    return readFileSync(join(browser, name), 'utf8');
  };
  return { index, shell: named(SHELL, 'styles-<hash>.css'), content: named(CONTENT, 'content.css') };
}

const CLASS = /\.((?:\\[0-9a-f]{1,6} ?|\\.|[\w-])+)/gi;
const unescaped = (name: string) => name.replace(/\\([0-9a-f]{1,6}) ?/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, '$1');

/** The classes that a selector of the stylesheet names. */
export function classSelectors(css: string): Set<string> {
  const classes = new Set<string>();
  postcss.parse(css).walkRules((rule) => {
    for (const [, name] of rule.selector.matchAll(CLASS)) classes.add(unescaped(name!));
  });
  return classes;
}

export function linkProblem(html: string): string | undefined {
  const links = stylesheetLinks(html);
  if (links.length === 2 && SHELL.test(links[0]!) && CONTENT.test(links[1]!)) return undefined;
  return `index.html links ${links.join(', then ') || 'no stylesheet'}. It must link styles-<hash>.css and then content.css: keep the content link in <body>, since the build adds its own at the end of <head>.`;
}

export function supersetProblem(shell: string, content: string): string | undefined {
  const all = classSelectors(content);
  const missing = [...classSelectors(shell)].filter((name) => !all.has(name));
  if (!missing.length) return undefined;
  return `${missing.length} class(es) have a rule in the shell sheet and none in the content sheet: ${missing.slice(0, 10).join(', ')}. projects/docs/src/content.css must read every source that styles.css reads.`;
}

export function sizeProblem(content: string): string | undefined {
  const bytes = Buffer.byteLength(content);
  if (bytes <= CONTENT_LIMIT) return undefined;
  return `The content sheet is ${bytes} bytes, over the limit of ${CONTENT_LIMIT}. Every page downloads it. Cut what it holds, or raise CONTENT_LIMIT in scripts/stylesheets.ts and say why.`;
}

export const findProblems = (sheets: Sheets): string[] =>
  [linkProblem(sheets.index), supersetProblem(sheets.shell, sheets.content), sizeProblem(sheets.content)].filter((problem) => problem !== undefined);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const browser = process.argv[2];
  if (!browser) {
    console.error('Usage: pnpm exec tsx scripts/stylesheets.ts <browser folder>');
    process.exit(2);
  }
  const sheets = readSheets(resolve(browser));
  const problems = findProblems(sheets);
  for (const problem of problems) console.log(`FAIL ${problem}`);
  if (!problems.length)
    console.log(
      `PASS index.html links ${stylesheetLinks(sheets.index).join(', then ')}. The shell sheet is ${Buffer.byteLength(sheets.shell)} bytes with ${classSelectors(sheets.shell).size} classes, all in the content sheet, which is ${Buffer.byteLength(sheets.content)} bytes of ${CONTENT_LIMIT}.`,
    );
  process.exit(problems.length ? 1 : 0);
}
