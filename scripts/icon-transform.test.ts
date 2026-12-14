// Property: a file of the registry, which draws Lucide, comes out of `transformIcons` drawing the
// same icons of another library, with nothing of @lucide/angular left, and as a pair for the preview
// of the create page. A use it cannot write stops it.
// Harm when it breaks: an item installed for Tabler ships a Lucide icon its app has no package for,
// or the preview of the create page keeps Lucide for one icon while the rest changes.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { DATA_LIBRARIES, ICON_PACKAGES, iconSource, readIconData } from './icon-libraries';
import { transformIcons, type IconMap } from './icon-transform';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'projects/registry/src';
const map = JSON.parse(readFileSync(join(root, 'projects/registry/icon-map.json'), 'utf8')) as IconMap;
const source = (path: string) => readFileSync(join(root, SRC, path), 'utf8');

const names = (lucide: string, tabler: string, hugeicons: string, phosphor: string, remixicon: string) => ({ lucide, tabler, hugeicons, phosphor, remixicon });
const SAMPLE_MAP: IconMap = {
  uses: {
    'ui/sample/sample.ts': {
      from: 'ui/sample.tsx',
      icons: {
        LucideCheck: names('CheckIcon', 'IconCheck', 'Tick02Icon', 'CheckIcon', 'RiCheckLine'),
        LucideChevronDown: names('ChevronDownIcon', 'IconSelector', 'UnfoldMoreIcon', 'CaretDownIcon', 'RiArrowDownSLine'),
      },
    },
  },
  lucideOnly: { 'blocks/own/own.ts': 'registry/new-york-v4/blocks/own' },
};
const SAMPLE = `import { Component } from '@angular/core';
import { LucideCheck, LucideChevronDown, LucideDynamicIcon, type LucideIconInput } from '@lucide/angular';

const rows: { icon: LucideIconInput }[] = [{ icon: LucideCheck }];

@Component({
  selector: 't0-sample',
  imports: [LucideChevronDown, LucideDynamicIcon],
  template: \`
    <svg lucideChevronDown class="size-4" data-icon="inline-end" />
    <svg *t0Indicator lucideChevronDown />
    @for (row of rows; track $index) {
      <svg [lucideIcon]="row.icon" class="size-4" />
    }
  \`,
})
export class Sample {
  protected readonly rows = rows;
}
`;

describe('transformIcons, for a library', () => {
  it('writes each icon as an import of the package and svg[t0Icon], and takes Lucide out', () => {
    expect(transformIcons(SAMPLE, 'ui/sample/sample.ts', SAMPLE_MAP, { kind: 'library', library: 'tabler', root })).toBe(`import { Component } from '@angular/core';
import { Icon, type IconData } from '@/lib/icon';
import IconCheck from '@tabler/icons/outline/check.svg' with { loader: 'text' };
import IconSelector from '@tabler/icons/outline/selector.svg' with { loader: 'text' };

const rows: { icon: IconData }[] = [{ icon: IconCheck }];

@Component({
  selector: 't0-sample',
  imports: [Icon],
  template: \`
    <svg [t0Icon]="IconSelector" class="size-4" data-icon="inline-end" />
    <svg *t0Indicator [t0Icon]="IconSelector" />
    @for (row of rows; track $index) {
      <svg [t0Icon]="row.icon" class="size-4" />
    }
  \`,
})
export class Sample {
  protected readonly IconSelector = IconSelector;
  protected readonly rows = rows;
}
`);
  });

  it('imports the icons of Hugeicons by name from one package, and renames one whose name the file has', () => {
    const hugeicons = transformIcons(SAMPLE, 'ui/sample/sample.ts', SAMPLE_MAP, { kind: 'library', library: 'hugeicons', root });
    expect(hugeicons).toContain(`import { Tick02Icon, UnfoldMoreIcon } from '@hugeicons/core-free-icons';`);
    expect(hugeicons).toContain(`<svg [t0Icon]="UnfoldMoreIcon" class="size-4" data-icon="inline-end" />`);
    const taken = SAMPLE.replace('const rows:', 'const CheckIcon = 1;\nconst rows:');
    const phosphor = transformIcons(taken, 'ui/sample/sample.ts', SAMPLE_MAP, { kind: 'library', library: 'phosphor', root });
    expect(phosphor).toContain(`import CheckIconData from '@phosphor-icons/core/regular/check.svg' with { loader: 'text' };`);
    expect(phosphor).toContain(`[{ icon: CheckIconData }]`);
  });

  it('leaves a file that draws no icon, and a file shadcn ships with Lucide alone', () => {
    const plain = `import { Component } from '@angular/core';\n`;
    expect(transformIcons(plain, 'ui/plain/plain.ts', SAMPLE_MAP, { kind: 'library', library: 'tabler', root })).toBe(plain);
    expect(transformIcons(SAMPLE, 'blocks/own/own.ts', SAMPLE_MAP, { kind: 'library', library: 'tabler', root })).toBe(SAMPLE);
  });

  it('stops at a use it cannot write', () => {
    const run = (text: string, path = 'ui/sample/sample.ts') => () => transformIcons(text, path, SAMPLE_MAP, { kind: 'library', library: 'tabler', root });
    expect(run(SAMPLE, 'ui/other/other.ts')).toThrow(/icon-map\.json has no names for it/);
    expect(run(SAMPLE.replace('LucideCheck, ', 'LucideCheck, LucideX, '))).toThrow(/LucideX has no names/);
    expect(run(SAMPLE.replace('<svg lucideChevronDown class="size-4" data-icon="inline-end" />', '<svg lucideChevronDown class="size-4"></svg>'))).toThrow(/self-closed/);
    expect(run(SAMPLE.replace('class="size-4" data-icon="inline-end" />', 'class="size-4 ${extra}" />'))).toThrow(/plain string/);
    expect(run(SAMPLE.replace('<svg lucideChevronDown class', '<svg #mark lucideChevronDown class'))).toThrow(/template reference/);
  });

  it.each(DATA_LIBRARIES)('writes every file of the registry that draws an icon for %s, each icon from a file of the installed package', (library) => {
    const left: string[] = [];
    const missing: string[] = [];
    for (const path of Object.keys(map.uses)) {
      const text = transformIcons(source(path), path, map, { kind: 'library', library, root });
      if (/@lucide\/angular|\slucide[A-Z]\w*[\s/>]|\[lucideIcon\]|\bLucide[A-Z]\w+\b/.test(text)) left.push(path);
      for (const [, specifier] of text.matchAll(/from '([^']+\.svg)' with \{ loader: 'text' \}/g)) {
        // @tabler/icons maps `./*` to `./icons/*`, @phosphor-icons/core `./regular/*` to `./assets/regular/*`, and remixicon has no map.
        const file = specifier!.replace(/^@tabler\/icons\//, '@tabler/icons/icons/').replace(/^@phosphor-icons\/core\//, '@phosphor-icons/core/assets/');
        if (!existsSync(join(root, 'node_modules', file))) missing.push(`${path}: ${specifier}`);
      }
      if (text.includes(ICON_PACKAGES[library]) !== Object.keys(map.uses[path]!.icons).length > 0 && !/\[t0Icon\]/.test(text)) missing.push(`${path}: no icon of ${library}`);
    }
    expect(left).toEqual([]);
    expect(missing).toEqual([]);
  });
});

describe('transformIcons, for the preview of the create page', () => {
  it("writes each icon as lucide's own and the chosen library's, and data as a named icon", () => {
    expect(transformIcons(SAMPLE, 'ui/sample/sample.ts', SAMPLE_MAP, { kind: 'preview', helpers: '../../../preview-icons' })).toBe(`import { Component } from '@angular/core';
import { LucideCheck, LucideChevronDown, LucideDynamicIcon, type LucideIconInput } from '@lucide/angular';
import { Icon } from '@/lib/icon';
import { named, PreviewIcon, type PreviewIconInput, PreviewLucide } from '../../../preview-icons';

const rows: { icon: PreviewIconInput }[] = [{ icon: named(LucideCheck, 'IconCheck Tick02Icon CheckIcon RiCheckLine') }];

@Component({
  selector: 't0-sample',
  imports: [LucideChevronDown, LucideDynamicIcon, PreviewLucide, PreviewIcon, Icon],
  template: \`
    <svg *previewLucide lucideChevronDown class="size-4" data-icon="inline-end" /><svg *previewIcon="'IconSelector UnfoldMoreIcon CaretDownIcon RiArrowDownSLine'; let icon" [t0Icon]="icon" class="size-4" data-icon="inline-end" />
    <ng-container *t0Indicator><svg *previewLucide lucideChevronDown /><svg *previewIcon="'IconSelector UnfoldMoreIcon CaretDownIcon RiArrowDownSLine'; let icon" [t0Icon]="icon" /></ng-container>
    @for (row of rows; track $index) {
      <svg *previewLucide="row.icon; let lucide" [lucideIcon]="lucide" class="size-4" /><svg *previewIcon="let icon of row.icon" [t0Icon]="icon" class="size-4" />
    }
  \`,
})
export class Sample {
  protected readonly rows = rows;
}
`);
  });

  it('pairs every icon of every file of the registry that has names', () => {
    for (const path of Object.keys(map.uses)) {
      const before = source(path);
      const after = transformIcons(before, path, map, { kind: 'preview', helpers: '../preview-icons' });
      const icons = (text: string) => (text.match(/<svg(?=[\s/])[^>]*?\s(?:lucide[A-Z]\w*|\[lucideIcon\]=)/g) ?? []).length;
      expect([path, (after.match(/\*previewLucide/g) ?? []).length, (after.match(/\*previewIcon=/g) ?? []).length]).toEqual([path, icons(before), icons(before)]);
    }
  });
});

describe('an icon of Phosphor', () => {
  it('is the outline, and the solid one under the name of its file in the filled weight', () => {
    expect(iconSource(root, 'phosphor', 'StarIcon')!.specifier).toBe('@phosphor-icons/core/regular/star.svg');
    const solid = iconSource(root, 'phosphor', 'StarFillIcon')!;
    expect(solid.specifier).toBe('@phosphor-icons/core/fill/star-fill.svg');
    expect(existsSync(solid.file)).toBe(true);
  });

  // A class can fill the outline of the other libraries. In Phosphor and Remix Icon it is a path, so a full star would stay a ring.
  it('is the solid star in a rating, as in Remix Icon', () => {
    const draw = (library: 'phosphor' | 'remixicon') => transformIcons(source('ui/rating/rating.ts'), 'ui/rating/rating.ts', map, { kind: 'library', library, root });
    expect(draw('phosphor')).toContain(`from '@phosphor-icons/core/fill/star-fill.svg'`);
    expect(draw('remixicon')).toMatch(/from 'remixicon\/icons\/\w+\/star-fill\.svg'/);
  });
});

describe('the SVG files the spec of lib/icon.ts draws', () => {
  it('are the files of the installed packages', () => {
    const spec = readFileSync(join(root, SRC, 'lib/icon.spec.ts'), 'utf8');
    const text = (name: string) => JSON.parse(new RegExp(`^const ${name} = (".*");$`, 'm').exec(spec)![1]!) as string;
    expect(text('IconSelector')).toBe(readIconData(iconSource(root, 'tabler', 'IconSelector')!));
    expect(text('IconCheck')).toBe(readIconData(iconSource(root, 'tabler', 'IconCheck')!));
    expect(text('CircleCheckFilled')).toBe(readIconData(iconSource(root, 'tabler', 'IconCircleCheckFilled')!));
    expect(text('CaretDown')).toBe(readIconData(iconSource(root, 'phosphor', 'CaretDownIcon')!));
    expect(text('RiArrowDownSLine')).toBe(readIconData(iconSource(root, 'remixicon', 'RiArrowDownSLine')!));
  });
});
