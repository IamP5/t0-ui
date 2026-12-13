// Property: an icon from @lucide/angular, imported one class at a time, draws under the test builder
// the way projects/registry/src/agent/icons.md says, and every row of icon-map.json names a real export.
// Harm when it breaks: a ported component ships an icon that does not render, or that a screen reader announces.
import { Component, reflectComponentType, type Type } from '@angular/core';
import * as lucide from '@lucide/angular';
import { LucideCheck, LucideChevronDown, LucideDynamicIcon, LucideEllipsis } from '@lucide/angular';
import { render, screen } from '@testing-library/angular';

import map from '../../icon-map.json';

@Component({
  selector: 'button[t0IconProbe]',
  imports: [LucideChevronDown],
  template: `<ng-content /><svg
      lucideChevronDown
      data-slot="probe-icon"
      class="size-4 text-muted-foreground"
    />`,
})
class IconProbe {}

const svg = (root: Element, slot: string) => root.querySelector(`svg[data-slot="${slot}"]`)!;

describe('icons from @lucide/angular', () => {
  it('draws three icons, each hidden from assistive technology by default', async () => {
    const { container } = await render(
      `<svg lucideCheck data-slot="a" />
       <svg lucideChevronDown data-slot="b" />
       <svg lucideEllipsis data-slot="c" />`,
      { imports: [LucideCheck, LucideChevronDown, LucideEllipsis] },
    );
    for (const [slot, name] of [
      ['a', 'check'],
      ['b', 'chevron-down'],
      ['c', 'ellipsis'],
    ] as const) {
      const icon = svg(container, slot);
      expect(icon.namespaceURI).toBe('http://www.w3.org/2000/svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon).toHaveAttribute('viewBox', '0 0 24 24');
      expect(icon).toHaveAttribute('stroke', 'currentColor');
      expect(icon).toHaveClass('lucide', `lucide-${name}`);
      expect(
        icon.querySelectorAll('path, circle, rect, line, polyline, polygon, ellipse').length,
      ).toBeGreaterThan(0);
    }
    expect(svg(container, 'b').querySelector('path')).toHaveAttribute('d', 'm6 9 6 6 6-6');
  });

  it('keeps the classes and the data-slot a component writes on it', async () => {
    const { container } = await render(`<button t0IconProbe>Open</button>`, {
      imports: [IconProbe],
    });
    const icon = svg(container, 'probe-icon');
    expect(icon).toHaveClass('lucide', 'size-4', 'text-muted-foreground');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
  });

  it('takes a bound class, and a stroke width', async () => {
    const { container } = await render(
      `<svg lucideCheck data-slot="a" [class]="classes" strokeWidth="3" />`,
      {
        imports: [LucideCheck],
        componentProperties: { classes: 'size-3.5' },
      },
    );
    expect(svg(container, 'a')).toHaveClass('lucide', 'size-3.5');
    expect(svg(container, 'a')).toHaveAttribute('stroke-width', '3');
  });

  it('draws an icon chosen at run time from the class passed to lucideIcon', async () => {
    const { container } = await render(`<svg [lucideIcon]="icon" data-slot="a" class="size-4" />`, {
      imports: [LucideDynamicIcon],
      componentProperties: { icon: LucideEllipsis },
    });
    expect(svg(container, 'a')).toHaveClass('lucide-ellipsis', 'size-4');
    expect(svg(container, 'a')).toHaveAttribute('aria-hidden', 'true');
    expect(svg(container, 'a').querySelectorAll('circle').length).toBe(3);
  });

  it('is announced only when it is given a name', async () => {
    const { container } = await render(
      `<svg lucideCheck data-slot="titled" title="Done" />
       <svg lucideCheck data-slot="labelled" role="img" aria-label="Done" />`,
      { imports: [LucideCheck] },
    );
    expect(svg(container, 'titled')).toHaveAttribute('aria-hidden', 'false');
    expect(svg(container, 'titled').querySelector('title')).toHaveTextContent('Done');
    expect(svg(container, 'labelled')).toHaveAttribute('aria-hidden', 'false');
    expect(screen.getByRole('img', { name: 'Done' })).toBe(svg(container, 'labelled'));
  });
});

describe('icon-map.json', () => {
  const exported = lucide as unknown as Record<string, Type<unknown> | undefined>;
  const rows = Object.entries(map.icons);

  it('counts what it lists', () => {
    expect(rows.length).toBe(map.counts.total);
    expect(
      rows.filter(([, row]) => row.usedIn.some((dir) => dir === 'ui' || dir === 'blocks')).length,
    ).toBe(map.counts.uiAndBlocks);
  });

  it('names an export of @lucide/angular with that selector in every row', () => {
    const wrong = rows.flatMap(([name, row]) => {
      const cls = exported[row.import];
      const selector = cls && reflectComponentType(cls)?.selector;
      if (!selector)
        return [`${name}: @lucide/angular does not export the component ${row.import}`];
      const attribute = row.selector.slice('svg['.length, -1);
      if (!selector.split(',').some((part) => part.trim() === row.selector))
        return [`${name}: ${row.import} has the selector ${selector}, not ${row.selector}`];
      if (row.template !== `<svg ${attribute} />`)
        return [`${name}: the template ${row.template} does not use ${row.selector}`];
      return [];
    });
    expect(wrong).toEqual([]);
  });

  // The names an icon has in shadcn's other four libraries, per file: what scripts/icon-transform.ts writes a file with.
  it('gives every lucide icon a file draws one name in each of the five libraries', () => {
    const uses = Object.entries(map.uses);
    const pairs = uses.flatMap(([file, use]) => Object.entries(use.icons).map(([cls, names]) => [file, cls, names] as const));
    expect({ files: uses.length, icons: pairs.length }).toEqual({ files: map.counts.uses.files, icons: map.counts.uses.icons });
    expect(Object.keys(map.lucideOnly).length).toBe(map.counts.lucideOnly.files);
    const wrong = pairs.flatMap(([file, cls, names]) => {
      if (!exported[cls] || !reflectComponentType(exported[cls])) return [`${file}: @lucide/angular does not export the component ${cls}`];
      const given = Object.keys(names).sort().join(' ');
      if (given !== 'hugeicons lucide phosphor remixicon tabler') return [`${file}: ${cls} has the names of ${given}`];
      if (Object.values(names).some((name) => !/^[A-Z]\w+$/.test(name))) return [`${file}: ${cls} has a name that is no export`];
      // shadcn's own shapes: IconX of Tabler, RiX of Remix Icon, XIcon of the other three.
      if (!names.tabler.startsWith('Icon') || !names.remixicon.startsWith('Ri') || ![names.lucide, names.hugeicons, names.phosphor].every((name) => name.endsWith('Icon')))
        return [`${file}: ${cls} has a name in the wrong library`];
      return [];
    });
    expect(wrong).toEqual([]);
    // No file is in both lists: one shadcn ships with Lucide alone has no names.
    expect(uses.map(([file]) => file).filter((file) => file in map.lucideOnly)).toEqual([]);
  });
});
