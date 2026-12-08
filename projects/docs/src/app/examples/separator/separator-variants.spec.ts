// The variant demos of the separator page, as a reader sees them: the lines of each demo with their
// orientation and the text between them, the RTL demo following the frame's language, and each demo
// clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { SeparatorListDemo } from './list-demo';
import { SeparatorMenuDemo } from './menu-demo';
import { SeparatorRtlDemo } from './rtl-demo';
import { SeparatorVerticalDemo } from './vertical-demo';

// The orientation of every line each demo draws, in order.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, lines: readonly string[]])[] = [
  ['separator-vertical', SeparatorVerticalDemo, ['vertical', 'vertical']],
  ['separator-menu', SeparatorMenuDemo, ['vertical', 'vertical']],
  ['separator-list', SeparatorListDemo, ['horizontal', 'horizontal']],
  ['separator-rtl', SeparatorRtlDemo, ['horizontal']],
];

const linesOf = (container: Element): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[t0Separator]')];

// The text of an element, its children's texts joined by a space, since Angular drops the
// whitespace between them.
const text = (element: Element): string =>
  element.children.length ? [...element.children].map(text).join(' ') : element.textContent!.trim();

// The text of the element on each side of a line.
const sides = (line: Element): [string, string] => [text(line.previousElementSibling!), text(line.nextElementSibling!)];

describe('separator variant demos', () => {
  it.each(DEMOS)('%s draws its lines as announced separators with their orientation', async (_key, demo, lines) => {
    const { container } = await render(demo);
    const found = linesOf(container);
    expect(found.map((line) => line.getAttribute('aria-orientation'))).toEqual(lines);
    for (const line of found) {
      expect(line.getAttribute('data-slot')).toBe('separator');
      expect(line.getAttribute('role')).toBe('separator');
      expect(line.getAttribute('data-orientation')).toBe(line.getAttribute('aria-orientation'));
    }
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBe(0);
    } finally {
      fixture.destroy();
    }
  });

  it('divides Blog, Docs and Source in a row that gives the lines their height', async () => {
    const { container } = await render(SeparatorVerticalDemo);
    const [first, second] = linesOf(container);
    expect(sides(first)).toEqual(['Blog', 'Docs']);
    expect(sides(second)).toEqual(['Docs', 'Source']);
    expect(first.parentElement!.classList).toContain('h-5');
    expect(first.classList).toContain('data-[orientation=vertical]:self-stretch');
  });

  it('hides the menu line before Help together with Help below the md breakpoint', async () => {
    const { container } = await render(SeparatorMenuDemo);
    const [first, second] = linesOf(container);
    expect(sides(first)).toEqual(['Settings Manage preferences', 'Account Profile & security']);
    expect(sides(second)).toEqual(['Account Profile & security', 'Help Support & docs']);
    expect(first.classList).not.toContain('hidden');
    expect(second.classList).toContain('hidden');
    expect(second.classList).toContain('md:block');
    expect(second.nextElementSibling!.classList).toContain('hidden');
    expect(second.nextElementSibling!.classList).toContain('md:flex');
  });

  it('puts a line between each pair of list items', async () => {
    const { container } = await render(SeparatorListDemo);
    const [first, second] = linesOf(container);
    expect(sides(first)).toEqual(['Item 1 Value 1', 'Item 2 Value 2']);
    expect(sides(second)).toEqual(['Item 2 Value 2', 'Item 3 Value 3']);
  });

  it('draws the RTL demo right to left by default, and follows the language of the frame', async () => {
    const preview = new PreviewLanguage();
    const { container, fixture } = await render(SeparatorRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(sides(linesOf(container)[0])[1]).toBe('مجموعة من المكونات المصممة بشكل جميل يمكنك تخصيصها وتوسيعها والبناء عليها.');

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(sides(linesOf(container)[0])[0]).toBe('shadcn/ui The Foundation for your Design System');

    preview.language.set('he');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('rtl');
  });
});
