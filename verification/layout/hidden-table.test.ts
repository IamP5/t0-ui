// The property: no `table` element carries `sr-only`, in a template, a markdown code sample or a
// guide. A chart's data table is hidden by `sr-only` on a wrapper around it.
// The harm: a table is never narrower than its content, and `sr-only` sets `white-space: nowrap`,
// so a table that carries it keeps a box as wide as its caption on one line: 297px in a 260px
// chart, 3px past the preview frame in the text metrics of Linux. A guide that shows the pattern
// teaches it to every agent and user who copies it.
//
// The test reads every tracked source file, so files that git ignores follow their sources.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ROOTS = ['projects', 'packages', '.agents'];
const SOURCE = /\.(ts|html|md|mdx)$/;
/** An opening `table` tag, over as many lines as its attributes take. */
const TABLE_TAG = /<table\b[^>]*>/g;

/** `path:line` of every `table` tag whose attributes name `sr-only`, in any binding or order. */
function hiddenTables(): string[] {
  const files = execFileSync('git', ['ls-files', '-z', ...ROOTS], { cwd: repo, encoding: 'utf8' })
    .split('\0')
    // Git still lists a file that the working tree deleted and nobody committed.
    .filter((path) => SOURCE.test(path) && existsSync(join(repo, path)));
  if (files.length < 500) throw new Error(`git ls-files found ${files.length} source files, and the repo has over 500.`);
  return files.flatMap((path) => {
    const text = readFileSync(join(repo, path), 'utf8');
    return [...text.matchAll(TABLE_TAG)]
      .filter((match) => match[0].includes('sr-only'))
      .map((match) => `${path}:${text.slice(0, match.index).split('\n').length}`);
  });
}

describe('a hidden data table', () => {
  it('carries sr-only on a wrapper, never on the table itself', () => {
    expect(hiddenTables()).toEqual([]);
  });
});
