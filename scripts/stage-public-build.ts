// Stages a docs build for a deploy, with the files that pages opened before the deploy still ask for.
// Usage: pnpm exec tsx scripts/stage-public-build.ts --new <dir> --earlier <dir>... --out <dir>
//
// Each <dir> is the `browser` folder of a build. A deploy replaces every file of the site, and a
// build renames each script it changed, so a tab that runs the build before it gets a 404 for the
// lazy scripts it has not loaded yet. The staging folder is the new build plus every content-hashed
// file of the earlier builds that the new build lacks. Deploy the staging folder.
//
// It never overwrites a file, and it copies no file whose name has no hash: index.html, llms.txt,
// favicon.ico, r/ and images/ belong to the new build alone.
//
// The build writes one file that index.html links with no hash in its name: content.css, which
// angular.json keeps out of the initial bundle with `inject: false`. The staging folder gives it
// one, content-<hash>.css, and index.html links that. A tab of an earlier deploy then gets the
// stylesheet of its own build, as it gets its scripts. So each --earlier is a staging folder that
// was deployed, not the build it was made from.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// The names `ng build` gives with `outputHashing: all`, read from dist/docs/browser:
//   main-MZYKCPVI.js, styles-VOYNQZBI.css   an entry: its name, then 8 of A-Z and 0-9
//   chunk-DmVgvWZ8.js, chunk-woXpYk--.js    a shared or lazy script: `chunk-`, then 8 of base64url
//   media/geist-latin-wght-normal-T72VVCUW.woff2   a file a stylesheet names: as an entry, under media/
// `chunk-` is the build's own prefix for a hashed script, so no unhashed file has it.
// A stylesheet of an earlier build loads a font when a page first shows text in its range, so a tab
// that is still open needs the fonts as it needs the scripts.
const ENTRY = /^[a-z][a-z0-9-]*-[A-Z0-9]{8}\.(?:js|css)$/;
const CHUNK = /^chunk-[A-Za-z0-9_-]{8}\.js$/;
const MEDIA = /^media\/[^/]+-[A-Z0-9]{8}\.[a-z0-9]+$/;

/** True for a path, relative to the build folder with `/` between its parts, whose name carries the hash of its content. */
export const isContentHashed = (path: string): boolean => ENTRY.test(path) || CHUNK.test(path) || MEDIA.test(path);

const STYLESHEET_LINK = /<link\b[^>]*\brel="stylesheet"[^>]*>/g;
const hrefOf = (link: string) => /\bhref="([^"]*)"/.exec(link)?.[1];

/** The stylesheets next to index.html that it links by a name with no hash, each once, in the order of the links. */
export function unhashedStylesheets(html: string): string[] {
  const names = [...html.matchAll(STYLESHEET_LINK)].map(([link]) => hrefOf(link));
  return [...new Set(names.filter((name): name is string => !!name && /^[^/:?#]+\.css$/.test(name) && !isContentHashed(name)))];
}

/** The name the staging folder gives a file with these bytes: the hash goes where the build puts its own. */
export function hashedName(name: string, bytes: Uint8Array): string {
  const hash = BigInt(`0x${createHash('sha256').update(bytes).digest('hex')}`).toString(36).toUpperCase().padStart(8, '0').slice(0, 8);
  return name.replace(/(\.[a-z0-9]+)$/, `-${hash}$1`);
}

/** index.html with each stylesheet link of a renamed file pointing at its new name. */
export const relinked = (html: string, renamed: ReadonlyMap<string, string>): string =>
  html.replace(STYLESHEET_LINK, (link) => {
    const to = renamed.get(hrefOf(link) ?? '');
    return to ? link.replace(/\bhref="[^"]*"/, `href="${to}"`) : link;
  });

/** Gives each stylesheet that the index.html of `dir` links with no hash its hashed name, and returns old name to new. */
function hashStylesheets(dir: string): Map<string, string> {
  const index = join(dir, 'index.html');
  const html = readFileSync(index, 'utf8');
  const renamed = new Map<string, string>();
  for (const name of unhashedStylesheets(html)) {
    const to = hashedName(name, readFileSync(join(dir, name)));
    renameSync(join(dir, name), join(dir, to));
    renamed.set(name, to);
  }
  if (renamed.size) writeFileSync(index, relinked(html, renamed));
  return renamed;
}

/** The files of one build folder: each path, relative to the folder with `/` between its parts, and its size in bytes. */
export type BuildFiles = ReadonlyMap<string, number>;

export interface Added {
  /** The earlier build the file comes from, as the caller named it. */
  readonly from: string;
  readonly path: string;
  readonly bytes: number;
}

/**
 * The files to add to the new build: each content-hashed file of an earlier build that neither the
 * new build nor a build earlier in the list has. One name is one content, so the first one is kept.
 */
export function filesToAdd(next: BuildFiles, earlier: readonly { readonly name: string; readonly files: BuildFiles }[]): Added[] {
  const taken = new Set(next.keys());
  const added: Added[] = [];
  for (const build of earlier) {
    for (const [path, bytes] of build.files) {
      if (!isContentHashed(path) || taken.has(path)) continue;
      taken.add(path);
      added.push({ from: build.name, path, bytes });
    }
  }
  return added;
}

/** One line per earlier build: how many files it added and their size. */
export function summary(earlier: readonly string[], added: readonly Added[]): string[] {
  return earlier.map((name) => {
    const own = added.filter((file) => file.from === name);
    return `${name}: added ${own.length} file(s), ${own.reduce((sum, file) => sum + file.bytes, 0)} bytes`;
  });
}

/** Why the folders cannot be staged, or nothing. Every path is absolute. */
export function refusal(next: string, earlier: readonly string[], out: string, outHolds: 'nothing' | 'files'): string | undefined {
  if (outHolds === 'files') return `--out ${out} exists and is not empty.`;
  const inside = [next, ...earlier].find((input) => out === input || out.startsWith(input + sep));
  return inside ? `--out ${out} is inside ${inside}.` : undefined;
}

/** The files of the folder `dir`, as `BuildFiles`. */
export function readFiles(dir: string): Map<string, number> {
  const files = new Map<string, number>();
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files.set(relative(dir, path).split(sep).join('/'), statSync(path).size);
  }
  return files;
}

/**
 * Writes the staging folder `out`: a copy of the build `next`, its unhashed stylesheets renamed, and the
 * files `filesToAdd` takes from the `earlier` staging folders. Every path is absolute; the caller checks them.
 */
export function stage(next: string, earlier: readonly string[], out: string): { renamed: Map<string, string>; added: Added[] } {
  cpSync(next, out, { recursive: true });
  const renamed = hashStylesheets(out);
  const added = filesToAdd(readFiles(out), earlier.map((dir) => ({ name: dir, files: readFiles(dir) })));
  for (const file of added) {
    mkdirSync(dirname(join(out, file.path)), { recursive: true });
    // errorOnExist: the plan never names a file the staging folder has, and a copy must not prove it wrong in silence.
    cpSync(join(file.from, file.path), join(out, file.path), { force: false, errorOnExist: true });
  }
  return { renamed, added };
}

function fail(message: string): never {
  console.error(`${message}\nUsage: pnpm exec tsx scripts/stage-public-build.ts --new <dir> --earlier <dir>... --out <dir>`);
  process.exit(2);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const given: Record<'--new' | '--earlier' | '--out', string[]> = { '--new': [], '--earlier': [], '--out': [] };
  let flag: keyof typeof given | undefined;
  for (const arg of process.argv.slice(2)) {
    if (arg in given) flag = arg as keyof typeof given;
    else if (flag) given[flag].push(resolve(arg));
    else fail(`${arg} follows no flag.`);
  }
  const [next, out] = [given['--new'][0], given['--out'][0]];
  const earlier = given['--earlier'];
  if (!next || !out || given['--new'].length !== 1 || given['--out'].length !== 1) fail('Give one --new and one --out.');
  for (const dir of [next, ...earlier]) if (!existsSync(join(dir, 'index.html'))) fail(`${dir} has no index.html, so it is not a build.`);
  for (const dir of earlier) {
    const [unhashed] = unhashedStylesheets(readFileSync(join(dir, 'index.html'), 'utf8'));
    if (unhashed) fail(`${dir} links ${unhashed}, which has no hash, so it is a build and not the staging folder that was deployed. Pass that folder.`);
  }
  const no = refusal(next, earlier, out, existsSync(out) && readdirSync(out).length > 0 ? 'files' : 'nothing');
  if (no) fail(no);

  const { renamed, added } = stage(next, earlier, out);
  console.log(`staged ${next} into ${out}`);
  for (const [from, to] of renamed) console.log(`renamed ${from} to ${to}, and index.html links it`);
  for (const line of summary(earlier, added)) console.log(line);
  console.log(`total: added ${added.length} file(s), ${added.reduce((sum, file) => sum + file.bytes, 0)} bytes`);
}
