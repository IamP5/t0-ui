// The variant demos of the badge page, as a reader sees them: each badge with its text and variant,
// the linked badge as a link an agent can press, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { BadgeColorsDemo } from './colors-demo';
import { BadgeCountDemo } from './count-demo';
import { BadgeIconDemo } from './icon-demo';
import { BadgeLinkDemo } from './link-demo';
import { BadgeRtlDemo } from './rtl-demo';
import { BadgeSpinnerDemo } from './spinner-demo';
import { BadgeVariantsDemo } from './variants-demo';

interface Drawn {
  readonly text: string;
  readonly variant: string;
}

// Every badge of each demo, in the order the demo draws them, and whether the demo has a control an agent can use.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, badges: readonly Drawn[], usable: boolean])[] = [
  [
    'badge-variants',
    BadgeVariantsDemo,
    [
      { text: 'Default', variant: 'default' },
      { text: 'Secondary', variant: 'secondary' },
      { text: 'Destructive', variant: 'destructive' },
      { text: 'Outline', variant: 'outline' },
      { text: 'Ghost', variant: 'ghost' },
    ],
    false,
  ],
  [
    'badge-icon',
    BadgeIconDemo,
    [
      { text: 'Verified', variant: 'secondary' },
      { text: 'Bookmark', variant: 'outline' },
    ],
    false,
  ],
  [
    'badge-spinner',
    BadgeSpinnerDemo,
    [
      { text: 'Deleting', variant: 'destructive' },
      { text: 'Generating', variant: 'secondary' },
    ],
    false,
  ],
  ['badge-link', BadgeLinkDemo, [{ text: 'Open Link', variant: 'default' }], true],
  [
    'badge-colors',
    BadgeColorsDemo,
    ['Blue', 'Green', 'Sky', 'Purple', 'Red'].map((text) => ({ text, variant: 'default' })),
    false,
  ],
  [
    'badge-rtl',
    BadgeRtlDemo,
    [
      { text: 'شارة', variant: 'default' },
      { text: 'ثانوي', variant: 'secondary' },
      { text: 'مدمر', variant: 'destructive' },
      { text: 'مخطط', variant: 'outline' },
      { text: 'متحقق', variant: 'secondary' },
      { text: 'إشارة مرجعية', variant: 'outline' },
    ],
    false,
  ],
];

const badgesOf = (container: Element): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[t0Badge], [t0BadgeLink]')];

const drawn = (badge: HTMLElement): Drawn => ({ text: badge.textContent!.replace(/\s+/g, ' ').trim(), variant: badge.getAttribute('data-variant')! });

describe('badge variant demos', () => {
  it.each(DEMOS)('%s draws its badges with their text and variant', async (_key, demo, badges) => {
    const { container } = await render(demo);
    expect(badgesOf(container).map(drawn)).toEqual(badges);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, _badges, usable) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(usable);
    } finally {
      fixture.destroy();
    }
  });

  it('puts each icon on the side its data-icon names, so the badge trims that padding', async () => {
    const { container } = await render(BadgeIconDemo);
    const [verified, bookmark] = badgesOf(container);
    expect(verified.firstElementChild?.getAttribute('data-icon')).toBe('inline-start');
    expect(bookmark.lastElementChild?.getAttribute('data-icon')).toBe('inline-end');
    expect(verified.className).toContain('has-data-[icon=inline-start]:ps-1.5');
  });

  it('draws the spinners before and after their text, each announced as loading', async () => {
    const { container } = await render(BadgeSpinnerDemo);
    const [deleting, generating] = badgesOf(container);
    expect(deleting.firstElementChild?.getAttribute('data-slot')).toBe('spinner');
    expect(generating.lastElementChild?.getAttribute('data-slot')).toBe('spinner');
    expect(within(container).getAllByRole('status', { name: 'Loading' })).toHaveLength(2);
  });

  it('draws the link demo as a real link to its href', async () => {
    await render(BadgeLinkDemo);
    const link = screen.getByRole('link', { name: 'Open Link' });
    expect(link.getAttribute('href')).toBe('#link');
    expect(link.getAttribute('data-slot')).toBe('button');
  });

  it('keeps the custom colors of the colors demo over the default variant', async () => {
    const { container } = await render(BadgeColorsDemo);
    const blue = badgesOf(container)[0];
    expect(blue.classList).toContain('bg-blue-50');
    expect(blue.classList).not.toContain('bg-primary');
    expect(blue.classList).not.toContain('text-primary-foreground');
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(BadgeRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(BadgeRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const row = container.querySelector('div')!;
    expect(row.getAttribute('dir')).toBe('rtl');
    expect(badgesOf(container).map(drawn)[0].text).toBe('תג');

    preview.language.set('en');
    fixture.detectChanges();
    expect(row.getAttribute('dir')).toBe('ltr');
    expect(badgesOf(container).map((badge) => drawn(badge).text)).toEqual(['Badge', 'Secondary', 'Destructive', 'Outline', 'Verified', 'Bookmark']);
  });

  it('counts in the count demo, stops at 0, and pops once for each change', async () => {
    const { container } = await render(BadgeCountDemo);
    const [badge] = badgesOf(container);
    const text = () => badge.querySelector('.sr-only')!.textContent;
    const button = (name: string) => within(container).getByRole('button', { name });
    expect([text(), badge.classList.contains('motion-pop')]).toEqual(['8', false]);
    expect(badge.closest('[aria-live="polite"]')).toBeTruthy();

    await userEvent.click(button('Add one'));
    expect([text(), badge.classList.contains('motion-pop')]).toEqual(['9', true]);
    badge.dispatchEvent(new Event('animationend'));
    await userEvent.click(button('Add one'));
    expect([text(), badge.classList.contains('motion-pop')]).toEqual(['10', true]);

    button('Remove one').focus();
    await userEvent.keyboard('{Enter}'.repeat(12));
    expect(text()).toBe('0');
    expect(button('Remove one').getAttribute('aria-disabled')).toBe('true');
  });

  it('is agent-ready in the count demo', async () => {
    const fixture = TestBed.createComponent(BadgeCountDemo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, 'badge-count');
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBe(2);
    } finally {
      fixture.destroy();
    }
  });
});
