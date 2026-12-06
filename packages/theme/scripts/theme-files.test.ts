import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

import { renderThemeFiles } from './theme-files';

const files = renderThemeFiles();
const [themeCss, typesetCss] = files.map((f) => f.path);

describe('generated styles', () => {
  it.each(files.map((f) => [f.path.split('/').pop(), f] as const))(
    '%s matches the generator (run `pnpm exec tsx packages/theme/scripts/generate-theme.ts`)',
    (_, { path, content }) => {
      expect(readFileSync(path, 'utf8')).toBe(content);
    },
  );
});

describe('Tailwind build of the generated styles', () => {
  const dir = mkdtempSync(join(tmpdir(), 't0-theme-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('produces theme utilities and the typeset classes', () => {
    writeFileSync(
      join(dir, 'probe.html'),
      '<div class="bg-primary text-primary-foreground border-border rounded-xl shadow-md font-heading tracking-tight dark:bg-card"></div>',
    );
    writeFileSync(
      join(dir, 'input.css'),
      [
        '@import "tailwindcss" source(none);',
        `@import ${JSON.stringify(themeCss)};`,
        `@import ${JSON.stringify(typesetCss)};`,
        `@source ${JSON.stringify(join(dir, 'probe.html'))};`,
      ].join('\n'),
    );
    const bin = resolve(__dirname, '../../../node_modules/.bin/tailwindcss');
    execFileSync(bin, ['-i', join(dir, 'input.css'), '-o', join(dir, 'out.css')], {
      stdio: 'pipe',
    });
    const out = readFileSync(join(dir, 'out.css'), 'utf8');

    expect(out).toMatch(/\.bg-primary \{\s*background-color: var\(--primary\);/);
    expect(out).toMatch(/\.rounded-xl \{\s*border-radius: calc\(var\(--radius\) \* 1\.4\);/);
    for (const utility of [
      'text-primary-foreground',
      'border-border',
      'shadow-md',
      'font-heading',
      'tracking-tight',
    ]) {
      expect(out).toContain(`.${utility} {`);
    }
    expect(out).toContain('.dark\\:bg-card:is(.dark *)');
    expect(out).toContain(':where(.typeset-docs)');
    expect(out).toMatch(/--color-muted-foreground: var\(--muted-foreground\)/);
    expect(out).toContain('color-scheme: dark;');
  });
});
