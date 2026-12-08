// The demos of the hover card page, as a reader uses them: keyboard focus on each link opens its card,
// Escape closes it and leaves focus on the link, the pointer opens each card on the side it names, and
// each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { HoverCardDemo } from '../hover-card-demo';
import { HoverCardRtlDemo } from './rtl-demo';
import { HoverCardSidesDemo } from './sides-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo the page draws, the name of the link the reader reaches first, and the text of its card.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, link: string, text: string])[] = [
  ['hover-card', HoverCardDemo, 'Hover Here', '@nextjs The React Framework – created and maintained by @vercel. Joined December 2021'],
  ['hover-card-sides', HoverCardSidesDemo, 'left', 'Hover Card This hover card appears on the left side of the trigger.'],
  ['hover-card-rtl', HoverCardRtlDemo, 'يسار', 'سماعات لاسلكية ٩٩.٩٩ $'],
];

// The card that belongs to `link`: the content part right after it in the same hover card.
const cardOf = (link: HTMLElement): HTMLElement => {
  const card = link.nextElementSibling as HTMLElement;
  expect(card.getAttribute('data-slot')).toBe('hover-card-content');
  return card;
};
// The card's text, one space between the text of each element, as Angular drops the whitespace between them.
const text = (element: HTMLElement): string => {
  const words: string[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) words.push(walker.currentNode.textContent!.trim());
  return words.filter(Boolean).join(' ').replace(/\s+/g, ' ');
};

describe('hover card demos', () => {
  it.each(DEMOS)('%s opens on keyboard focus and closes on Escape', async (_key, demo, name, content) => {
    const user = userEvent.setup();
    const { container } = await render(demo);
    const link = within(container).getByRole('link', { name });
    expect(link.getAttribute('href')).toBeTruthy();
    const card = cardOf(link);
    expect(card.hidden).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(link);
    await waitFor(() => expect(card.hidden).toBe(false));
    expect(text(card)).toBe(content);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(card.hidden).toBe(true));
    expect(document.activeElement).toBe(link);
  });

  it('opens the card of each side link under the pointer, on that side, and closes it when the pointer leaves', async () => {
    const user = userEvent.setup();
    const { container } = await render(HoverCardSidesDemo);
    for (const side of ['left', 'top', 'bottom', 'right']) {
      const link = within(container).getByRole('link', { name: side });
      expect(link.getAttribute('data-variant')).toBe('outline');
      const card = cardOf(link);
      await user.hover(link);
      await waitFor(() => expect(card.hidden).toBe(false));
      expect(document.activeElement).toBe(document.body);
      expect(card.getAttribute('data-side')).toBe(side);
      expect(text(card)).toBe(`Hover Card This hover card appears on the ${side} side of the trigger.`);
      await user.pointer({ target: document.body, coords: { clientX: 900, clientY: 900 } });
      await waitFor(() => expect(card.hidden).toBe(true));
    }
  });

  it('draws the RTL demo right to left in Arabic, the card included, on the side each link names', async () => {
    const user = userEvent.setup();
    const { container } = await render(HoverCardRtlDemo);
    expect(container.querySelector('.grid')!.getAttribute('dir')).toBe('rtl');
    expect(within(container).getAllByRole('link')).toHaveLength(6);
    const link = within(container).getByRole('link', { name: 'بداية السطر' });
    link.focus();
    const card = cardOf(link);
    await waitFor(() => expect(card.hidden).toBe(false));
    expect(card.getAttribute('dir')).toBe('rtl');
    // The start of a right-to-left line is its right side.
    expect(card.getAttribute('data-side')).toBe('right');
    await user.keyboard('{Escape}');
    await settle();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(HoverCardRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('.grid')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    const top = within(container).getByRole('link', { name: 'למעלה' });
    expect(text(cardOf(top))).toBe('אוזניות אלחוטיות 99.99 $');

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(within(container).getByRole('link', { name: 'Top' })).toBeTruthy();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS.map(([key, demo]) => [key, demo] as const))('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });
});
