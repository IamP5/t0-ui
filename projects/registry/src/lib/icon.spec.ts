// Property: `svg[t0Icon]` draws an icon of Tabler, Hugeicons, Phosphor and Remix Icon from the data
// its package ships, imported as a component of the registry imports it, with the attributes the
// React component of that library gives its <svg>.
// Harm when it breaks: a component installed for another library than Lucide draws no icon, or one
// that shadcn's classes size or color wrongly, or one a screen reader announces.
import { Component, signal } from '@angular/core';
import { UnfoldMoreIcon } from '@hugeicons/core-free-icons';
import { render, screen } from '@testing-library/angular';

import { Icon, IconDrawing, type IconData } from './icon';

// The files of the packages, as a component imports them: `import IconSelector from '@tabler/icons/outline/selector.svg' with { loader: 'text' }`.
// The test builder leaves an import of a package to vitest, which reads an .svg as an address, so the text is written here.
// scripts/icon-transform.test.ts holds each to the file of the installed package.
const CaretDown = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z\"/></svg>";
const CircleCheckFilled = "<svg\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"currentColor\"\n  class=\"icon icon-tabler icons-tabler-filled icon-tabler-circle-check\"\n>\n  <path stroke=\"none\" d=\"M0 0h24v24H0z\" fill=\"none\" />\n  <path d=\"M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-1.293 5.953a1 1 0 0 0 -1.32 -.083l-.094 .083l-3.293 3.292l-1.293 -1.292l-.094 -.083a1 1 0 0 0 -1.403 1.403l.083 .094l2 2l.094 .083a1 1 0 0 0 1.226 0l.094 -.083l4 -4l.083 -.094a1 1 0 0 0 -.083 -1.32z\" />\n</svg>";
const IconCheck = "<svg\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n  class=\"icon icon-tabler icons-tabler-outline icon-tabler-check\"\n>\n  <path stroke=\"none\" d=\"M0 0h24v24H0z\" fill=\"none\" />\n  <path d=\"M5 12l5 5l10 -10\" />\n</svg>";
const IconSelector = "<svg\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n  class=\"icon icon-tabler icons-tabler-outline icon-tabler-selector\"\n>\n  <path stroke=\"none\" d=\"M0 0h24v24H0z\" fill=\"none\" />\n  <path d=\"M8 9l4 -4l4 4\" />\n  <path d=\"M16 15l-4 4l-4 -4\" />\n</svg>";
const RiArrowDownSLine = "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M11.9999 13.1714L16.9497 8.22168L18.3639 9.63589L11.9999 15.9999L5.63599 9.63589L7.0502 8.22168L11.9999 13.1714Z\"/></svg>";

const XMLNS = 'http://www.w3.org/2000/svg';
const svg = (root: Element, slot: string) => root.querySelector(`svg[data-slot="${slot}"]`)!;
const attributes = (element: Element) => Object.fromEntries(element.getAttributeNames().map((name) => [name, element.getAttribute(name)]));
const paths = (element: Element) => [...element.children].map((child) => child.getAttribute('d'));

describe('svg[t0Icon]', () => {
  // The attributes of createReactComponent.ts and defaultAttributes.ts of @tabler/icons-react 3.34.1
  // (packages/icons-react/src of tabler/tabler-icons at v3.34.1), as shadcn's IconTabler renders an
  // outline icon: no `stroke` prop, so the default 2. Its nodes leave out the box path
  // (.build/build-icons.mjs). React writes the class as `tabler-icon tabler-icon-<name> <className>`.
  it("draws a Tabler outline as @tabler/icons-react does: 24px, no fill, a 2px round stroke, the library's classes, without the box path", async () => {
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="a" class="size-4" />`, { imports: [Icon], componentProperties: { icon: IconSelector } });
    const icon = svg(container, 'a');
    expect(icon.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(attributes(icon)).toEqual({
      'data-slot': 'a',
      class: 'size-4 tabler-icon tabler-icon-selector',
      xmlns: XMLNS,
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });
    expect([...icon.children].map((child) => [child.namespaceURI, child.localName])).toEqual(Array(2).fill(['http://www.w3.org/2000/svg', 'path']));
    expect(paths(icon)).toEqual(['M8 9l4 -4l4 4', 'M16 15l-4 4l-4 -4']);
  });

  it('draws a filled Tabler icon in the text color, with no stroke', async () => {
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="a" />`, { imports: [Icon], componentProperties: { icon: CircleCheckFilled } });
    const icon = svg(container, 'a');
    expect(icon).toHaveClass('tabler-icon', 'tabler-icon-circle-check-filled');
    // defaultAttributes.filled of @tabler/icons-react 3.34.1, with `fill` the color.
    expect(attributes(icon)).toEqual({
      'data-slot': 'a',
      class: 'tabler-icon tabler-icon-circle-check-filled',
      xmlns: XMLNS,
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      stroke: 'none',
      'aria-hidden': 'true',
    });
    expect(icon.children).toHaveLength(1);
  });

  // The attributes of packages/react/src/HugeiconsIcon.tsx of hugeicons/hugeicons, the source of
  // @hugeicons/react (1.1.11 there; the changelog has no change to the component after 1.1.1, the
  // version shadcn locks), with the `strokeWidth={2}` of shadcn's registry/icons/create-icon-loader.tsx.
  it('draws a Hugeicons icon as <HugeiconsIcon strokeWidth={2} /> does: every node stroked 2px in the text color', async () => {
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="a" class="size-4" />`, { imports: [Icon], componentProperties: { icon: UnfoldMoreIcon } });
    const icon = svg(container, 'a');
    expect(attributes(icon)).toEqual({
      'data-slot': 'a',
      class: 'size-4',
      xmlns: XMLNS,
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'none',
      color: 'currentColor',
      stroke: 'currentColor',
      'stroke-width': '2',
      'aria-hidden': 'true',
    });
    expect(icon.children).toHaveLength(UnfoldMoreIcon.length);
    expect(paths(icon)).toEqual(UnfoldMoreIcon.map(([, node]) => node['d']));
    for (const child of icon.children) {
      // The package writes strokeWidth 1.5 and React's names. The <svg> gets SVG's names and the 2px shadcn asks.
      expect(attributes(child)).toMatchObject({ stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      expect(child.getAttributeNames().filter((name) => /[A-Z]/.test(name) || name === 'key')).toEqual([]);
    }
  });

  it('draws the second tone of a Hugeicons icon first, in the order of the component', async () => {
    const nodes: IconData = [
      ['path', { d: 'M1 1', key: '0' }],
      ['path', { d: 'M2 2', opacity: '0.4', key: '1' }],
      ['path', { d: 'M3 3', key: '2' }],
      ['path', { d: 'M4 4', opacity: '0.4', key: '3' }],
    ];
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="a" />`, { imports: [Icon], componentProperties: { icon: nodes } });
    // HugeiconsIcon.tsx sorts with `hasOpacityB ? 1 : hasOpacityA ? -1 : 0`.
    const expected = [...nodes].sort(([, a], [, b]) => (b['opacity'] !== undefined ? 1 : a['opacity'] !== undefined ? -1 : 0)).map(([, node]) => node['d']);
    expect(paths(svg(container, 'a'))).toEqual(expected);
    expect(expected.slice(0, 2).sort()).toEqual(['M2 2', 'M4 4']);
  });

  // lib/IconBase.tsx and lib/context.ts of @phosphor-icons/react 2.1.10 (phosphor-icons/react at
  // v2.1.10): `xmlns`, the size of the context, 1em, the color as `fill`, and the 256 grid.
  it("draws a Phosphor icon as @phosphor-icons/react does: the regular weight, 1em, filled in the text color", async () => {
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="a" />`, { imports: [Icon], componentProperties: { icon: CaretDown } });
    const icon = svg(container, 'a');
    expect(attributes(icon)).toEqual({ 'data-slot': 'a', xmlns: XMLNS, width: '1em', height: '1em', viewBox: '0 0 256 256', fill: 'currentColor', 'aria-hidden': 'true' });
    expect(paths(icon)).toEqual(['M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z']);
  });

  // index.mjs of @remixicon/react 4.7.0, as published: every icon is
  // `<svg viewBox="0 0 24 24" xmlns="…" width={size} height={size} fill={color} {...props} className={"remixicon " + className}>` with one path.
  it('draws a Remix Icon as @remixicon/react does: 24px, filled in the text color, with the class remixicon', async () => {
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="a" class="ms-auto" />`, { imports: [Icon], componentProperties: { icon: RiArrowDownSLine } });
    const icon = svg(container, 'a');
    expect(attributes(icon)).toEqual({ 'data-slot': 'a', class: 'ms-auto remixicon', width: '24', height: '24', viewBox: '0 0 24 24', fill: 'currentColor', xmlns: 'http://www.w3.org/2000/svg', 'aria-hidden': 'true' });
    expect(icon.children).toHaveLength(1);
  });

  it('keeps an attribute the <svg> was written with, and a bound class', async () => {
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="a" width="12" stroke-width="3" [class]="classes" />`, {
      imports: [Icon],
      componentProperties: { icon: IconCheck, classes: 'size-3.5' },
    });
    const icon = svg(container, 'a');
    expect(attributes(icon)).toMatchObject({ width: '12', height: '24', 'stroke-width': '3' });
    expect(icon).toHaveClass('size-3.5', 'tabler-icon', 'tabler-icon-check');
  });

  it('is announced only when it is given a name', async () => {
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="plain" /><svg [t0Icon]="icon" data-slot="named" role="img" aria-label="Done" />`, {
      imports: [Icon],
      componentProperties: { icon: IconCheck },
    });
    expect(svg(container, 'plain')).toHaveAttribute('aria-hidden', 'true');
    expect(svg(container, 'named')).toHaveAttribute('aria-hidden', 'false');
    expect(screen.getByRole('img', { name: 'Done' })).toBe(svg(container, 'named'));
  });

  it('draws another icon when the data changes, and nothing while there is none', async () => {
    const data = signal<IconData | null>(IconSelector);
    const { container, fixture } = await render(`<svg [t0Icon]="icon()" data-slot="a" class="size-4" />`, { imports: [Icon], componentProperties: { icon: data } });
    const icon = svg(container, 'a');
    expect(icon.children).toHaveLength(2);

    data.set(CaretDown);
    await fixture.whenStable();
    expect(attributes(icon)).toEqual({ 'data-slot': 'a', class: 'size-4', xmlns: XMLNS, width: '1em', height: '1em', viewBox: '0 0 256 256', fill: 'currentColor', 'aria-hidden': 'true' });
    expect(icon.children).toHaveLength(1);

    data.set(null);
    await fixture.whenStable();
    expect(attributes(icon)).toEqual({ 'data-slot': 'a', class: 'size-4' });
    expect(icon.children).toHaveLength(0);
  });

  it('draws the text of any other SVG as it is written', async () => {
    const logo = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none" viewBox="0 0 32 32" class="mark"><g opacity="0.5"><path fill="#fff" d="M0 0h1"/></g></svg>';
    const { container } = await render(`<svg [t0Icon]="icon" data-slot="a" />`, { imports: [Icon], componentProperties: { icon: logo } });
    const icon = svg(container, 'a');
    expect(attributes(icon)).toEqual({ 'data-slot': 'a', class: 'mark', width: '32', height: '32', fill: 'none', viewBox: '0 0 32 32', 'aria-hidden': 'true' });
    expect(icon.innerHTML).toBe('<g opacity="0.5"><path fill="#fff" d="M0 0h1"></path></g>');
  });

  it('is the <svg> of one icon for a component that extends its drawing, as Spinner does', async () => {
    @Component({ selector: 'svg[t0Probe]', template: '', host: { role: 'status', 'aria-label': 'Loading', '[class]': '"size-4 animate-spin"' } })
    class Probe extends IconDrawing {
      protected readonly icon = () => IconSelector;
    }
    const { container } = await render(`<svg t0Probe data-slot="a" />`, { imports: [Probe] });
    const icon = svg(container, 'a');
    expect(icon).toHaveClass('size-4', 'animate-spin', 'tabler-icon', 'tabler-icon-selector');
    expect(icon).toHaveAttribute('aria-hidden', 'false');
    expect(screen.getByRole('status', { name: 'Loading' })).toBe(icon);
    expect(icon.children).toHaveLength(2);
  });
});
