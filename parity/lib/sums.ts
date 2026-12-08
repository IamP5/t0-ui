// The seal on the baseline: one sha256 per file, in the format `shasum -a 256 -c` reads.
import { createHash } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const SUMS_FILE = 'SHA256SUMS';

/** Every file under `dir` but the sums file, as sorted paths with forward slashes. */
export function baselineFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return (readdirSync(dir, { recursive: true, withFileTypes: true }) as import('node:fs').Dirent[])
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1).split('\\').join('/'))
    .filter((path) => path !== SUMS_FILE && !path.endsWith('.DS_Store'))
    .sort();
}

const sha256 = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const line = (dir: string, file: string) => `${sha256(join(dir, file))}  ${file}\n`;

export const isSealed = (dir: string) => existsSync(join(dir, SUMS_FILE));

/** Writes the sums once and makes every baseline file read-only. */
export function seal(dir: string): number {
  if (isSealed(dir)) throw new Error(`${join(dir, SUMS_FILE)} exists. A baseline is sealed once.`);
  const files = baselineFiles(dir);
  writeFileSync(join(dir, SUMS_FILE), files.map((file) => line(dir, file)).join(''));
  for (const file of [...files, SUMS_FILE]) chmodSync(join(dir, file), 0o444);
  return files.length;
}

/** The paths the sums file lists, in its order. */
export const listedFiles = (dir: string): string[] =>
  readFileSync(join(dir, SUMS_FILE), 'utf8')
    .split('\n')
    .flatMap((entry) => /^[0-9a-f]{64} {2}(.+)$/.exec(entry)?.[1] ?? []);

/**
 * Seals files added to a sealed baseline: appends one line per file and makes the files read-only.
 * The sums file is only appended to, so every line it held stays the same bytes at the same place.
 */
export function appendSums(dir: string, files: readonly string[]): void {
  const path = join(dir, SUMS_FILE);
  if (!readFileSync(path, 'utf8').endsWith('\n')) throw new Error(`${path} does not end with a line break, so a line cannot be appended to it.`);
  const listed = new Set(listedFiles(dir));
  const twice = files.filter((file) => listed.has(file));
  if (twice.length > 0) throw new Error(`${path} already lists ${twice.join(', ')}. A sealed file is never summed again.`);
  const lines = files.map((file) => line(dir, file)).join('');
  const mode = statSync(path).mode & 0o777;
  chmodSync(path, mode | 0o200);
  try {
    appendFileSync(path, lines);
  } finally {
    chmodSync(path, mode);
  }
  for (const file of files) chmodSync(join(dir, file), 0o444);
}

export interface SumsReport {
  readonly files: number;
  /** Empty when the baseline is the sealed one. */
  readonly problems: readonly string[];
}

export function verifySums(dir: string): SumsReport {
  if (!isSealed(dir)) return { files: 0, problems: [`${join(dir, SUMS_FILE)} is missing`] };
  const listed = new Map<string, string>();
  for (const line of readFileSync(join(dir, SUMS_FILE), 'utf8').split('\n')) {
    if (line === '') continue;
    const match = /^([0-9a-f]{64}) {2}(.+)$/.exec(line);
    if (!match) return { files: 0, problems: [`${SUMS_FILE} has a line that is not a checksum: ${line.slice(0, 80)}`] };
    listed.set(match[2]!, match[1]!);
  }
  const problems: string[] = [];
  const present = new Set(baselineFiles(dir));
  for (const [file, sum] of listed) {
    if (!present.has(file)) problems.push(`deleted: ${file}`);
    else if (sha256(join(dir, file)) !== sum) problems.push(`changed: ${file}`);
  }
  for (const file of present) if (!listed.has(file)) problems.push(`added: ${file}`);
  return { files: listed.size, problems };
}
