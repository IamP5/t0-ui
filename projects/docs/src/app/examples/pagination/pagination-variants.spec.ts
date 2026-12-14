// The variant demos of the pagination page, as a reader sees them: each page link with its name and
// current page, the rows per page select of the icons-only demo, the RTL demo in each language, and
// each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { PaginationIconsOnlyDemo } from './icons-only-demo';
import { PaginationIndicatorDemo } from './indicator-demo';
import { PaginationRtlDemo } from './rtl-demo';
import { PaginationSimpleDemo } from './simple-demo';

// Every link of each demo by its accessible name, in order, and the name of the current page.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, links: readonly string[], current: string | null])[] = [
  ['pagination-simple', PaginationSimpleDemo, ['1', '2', '3', '4', '5'], '2'],
  ['pagination-icons-only', PaginationIconsOnlyDemo, ['Go to previous page', 'Go to next page'], null],
  ['pagination-rtl', PaginationRtlDemo, ['Go to previous page', '١', '٢', '٣', 'Go to next page'], '٢'],
  ['pagination-indicator', PaginationIndicatorDemo, ['Go to previous page', '1', '2', '3', '4', '5', 'Go to next page'], '2'],
];

const linkNames = (): string[] =>
  screen.getAllByRole('link').map((link) => link.getAttribute('aria-label') ?? link.textContent!.trim());

// jsdom has no top layer, so an open list stays `display: none` and out of the accessibility tree.
document.head.append(
  Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }),
);

describe('pagination variant demos', () => {
  it.each(DEMOS)('%s draws its links and marks the current page', async (_key, demo, links, current) => {
    await render(demo);
    expect(linkNames()).toEqual(links);
    const marked = screen.queryAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page');
    expect(marked.map((link) => link.textContent!.trim())).toEqual(current === null ? [] : [current]);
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
      expect(result.entries > 0).toBe(true);
    } finally {
      fixture.destroy();
    }
  });

  it('draws the steps of the icons-only demo with their text hidden below the sm breakpoint', async () => {
    await render(PaginationIconsOnlyDemo);
    const previous = screen.getByRole('link', { name: 'Go to previous page' });
    expect(previous.querySelector('span')!.className).toBe('hidden sm:block');
    expect(screen.getByRole('navigation', { name: 'pagination' }).className).not.toContain('mx-auto');
  });

  it('picks another rows per page in the icons-only demo', async () => {
    const user = userEvent.setup();
    await render(PaginationIconsOnlyDemo);
    const trigger = screen.getByRole('combobox', { name: 'Rows per page' });
    expect(trigger.textContent!.trim()).toBe('25');
    await user.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByRole('option', { name: '50' }));
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.textContent!.trim()).toBe('50');
  });

  it('draws the RTL demo right to left in Arabic, with the steps in Arabic', async () => {
    await render(PaginationRtlDemo);
    expect(screen.getByRole('navigation').getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('link', { name: 'Go to previous page' }).textContent!.trim()).toBe('السابق');
    expect(screen.getByRole('link', { name: 'Go to next page' }).textContent!.trim()).toBe('التالي');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(PaginationRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const nav = screen.getByRole('navigation');
    expect(nav.getAttribute('dir')).toBe('rtl');
    expect(linkNames().slice(1, 4)).toEqual(['1', '2', '3']);
    expect(screen.getByRole('link', { name: 'Go to next page' }).textContent!.trim()).toBe('הבא');

    preview.language.set('en');
    fixture.detectChanges();
    expect(nav.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('link', { name: 'Go to previous page' }).textContent!.trim()).toBe('Previous');
  });

  it('moves the indicator with the page a reader chooses, and stops the steps at both ends', async () => {
    const user = userEvent.setup();
    await render(PaginationIndicatorDemo);
    const current = () => screen.getAllByRole('link').filter((link) => link.hasAttribute('data-highlight-target')).map((link) => link.textContent!.trim());
    expect(current()).toEqual(['2']);
    await user.click(screen.getByRole('link', { name: '4' }));
    expect(current()).toEqual(['4']);
    await user.click(screen.getByRole('link', { name: 'Go to next page' }));
    expect(current()).toEqual(['5']);
    const next = screen.getByRole('link', { name: 'Go to next page' });
    expect(next.getAttribute('aria-disabled')).toBe('true');
    await user.click(next);
    expect(current()).toEqual(['5']);
  });
});
