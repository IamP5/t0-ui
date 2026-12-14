// The variant demos of the card page, as a reader sees them: each card with its parts and controls,
// the behaviour each one shows, and each usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { CardEdgeToEdgeDemo } from './edge-to-edge-demo';
import { CardExpandableDemo } from './expandable-demo';
import { CardHoverDemo } from './hover-demo';
import { CardImageDemo } from './image-demo';
import { CardMetricDemo } from './metric-demo';
import { CardRtlDemo } from './rtl-demo';
import { CardSmallDemo } from './small-demo';
import { CardSpacingDemo } from './spacing-demo';

// Every demo with the card parts it draws, in document order, and the names of its buttons.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, slots: readonly string[], buttons: readonly string[]])[] = [
  [
    'card-small',
    CardSmallDemo,
    ['card', 'card-header', 'card-title', 'card-description', 'card-content', 'card-footer'],
    ['Set up scheduled reports', "See what's new"],
  ],
  [
    'card-spacing',
    CardSpacingDemo,
    ['card', 'card-header', 'card-title', 'card-description', 'card-action', 'card-content', 'card-footer'],
    ['Spacing 16px', 'Spacing 20px', 'Spacing 24px', 'Spacing 32px', 'Sign Up', 'Submit login', 'Login with Google'],
  ],
  [
    'card-edge-to-edge',
    CardEdgeToEdgeDemo,
    ['card', 'card-header', 'card-title', 'card-description', 'card-content', 'card-footer'],
    ['Decline', 'Accept'],
  ],
  [
    'card-image',
    CardImageDemo,
    ['card', 'card-header', 'card-action', 'card-title', 'card-description', 'card-footer'],
    ['View Event'],
  ],
  [
    'card-rtl',
    CardRtlDemo,
    ['card', 'card-header', 'card-title', 'card-description', 'card-action', 'card-content', 'card-footer'],
    ['إنشاء حساب', 'إرسال تسجيل الدخول', 'تسجيل الدخول باستخدام Google'],
  ],
  [
    'card-expandable',
    CardExpandableDemo,
    ['card', 'card-header', 'card-title', 'card-description', 'card-action', 'card-content'],
    ['Order details', 'Track the parcel'],
  ],
];

const slots = (container: Element): string[] =>
  [...container.querySelectorAll('[data-slot^="card"]')].map((element) => element.getAttribute('data-slot')!);

describe('card variant demos', () => {
  it.each(DEMOS)('%s draws its card parts and buttons', async (_key, demo, parts, buttons) => {
    const { container } = await render(demo);
    expect(slots(container)).toEqual(parts);
    expect([...container.querySelectorAll('button')].map((button) => button.getAttribute('aria-label') ?? button.textContent!.trim())).toEqual(
      buttons,
    );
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
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('draws the small card at the small size', async () => {
    const { container } = await render(CardSmallDemo);
    expect(container.querySelector('[data-slot="card"]')!.getAttribute('data-size')).toBe('sm');
    expect(container.querySelectorAll('li')).toHaveLength(3);
  });

  it('sets the card spacing from the pressed toggle, and keeps one toggle pressed', async () => {
    const user = userEvent.setup();
    const { container, fixture } = await render(CardSpacingDemo);
    const card = container.querySelector('[data-slot="card"]')!;
    expect(card.classList).toContain('[--card-spacing:--spacing(4)]');
    expect(screen.getByRole('button', { name: 'Spacing 16px' }).getAttribute('aria-pressed')).toBe('true');

    await user.click(screen.getByRole('button', { name: 'Spacing 32px' }));
    fixture.detectChanges();
    expect(card.classList).toContain('[--card-spacing:--spacing(8)]');
    expect(card.classList).not.toContain('[--card-spacing:--spacing(4)]');

    await user.click(screen.getByRole('button', { name: 'Spacing 32px' }));
    fixture.detectChanges();
    expect(screen.getByRole('button', { name: 'Spacing 32px' }).getAttribute('aria-pressed')).toBe('true');
    expect(card.classList).toContain('[--card-spacing:--spacing(8)]');
  });

  it('draws the edge-to-edge terms as a scrolling region that cancels the card inset', async () => {
    const { container } = await render(CardEdgeToEdgeDemo);
    const content = container.querySelector('[data-slot="card-content"]')!;
    expect(content.classList).toContain('-mb-(--card-spacing)');
    const terms = content.firstElementChild!;
    expect(terms.classList).toContain('-mx-(--card-spacing)');
    expect(terms.classList).toContain('overflow-y-scroll');
    expect(terms.querySelectorAll('p')).toHaveLength(4);
  });

  it('draws the image as the first image of the card, with its alt text', async () => {
    const { container } = await render(CardImageDemo);
    const card = container.querySelector('[data-slot="card"]')!;
    expect(card.querySelector(':scope > img')).toBe(screen.getByRole('img', { name: 'Event cover' }));
    expect(container.querySelector('[data-slot="card-action"] [data-slot="badge"]')!.textContent!.trim()).toBe('Featured');
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(CardRtlDemo);
    expect(container.querySelector('[data-slot="card"]')!.getAttribute('dir')).toBe('rtl');
    expect(screen.getByLabelText('البريد الإلكتروني')).toBeTruthy();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(CardRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const card = container.querySelector('[data-slot="card"]')!;
    expect(card.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'שלח התחברות' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(card.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('button', { name: 'Login with Google' })).toBeTruthy();
    expect(screen.getByLabelText('Password')).toBeTruthy();
  });

  it.each([
    ['card-metric', CardMetricDemo, 0],
    ['card-hover', CardHoverDemo, 2],
  ] as const)('%s is agent-ready', async (key, demo, entries) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent<unknown>(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBe(entries);
    } finally {
      fixture.destroy();
    }
  });

  it('writes the number of each metric as text in the title, with its change beside it', async () => {
    const { container } = await render(CardMetricDemo);
    const cards = [...container.querySelectorAll('[data-slot="card"]')];
    expect(cards.map((card) => card.querySelector('[data-slot="card-title"] .sr-only')!.textContent)).toEqual(['$48,290', '1,284']);
    expect(cards.map((card) => card.querySelector('[data-slot="card-action"]')!.textContent!.trim())).toEqual(['+12.5%', '-4.2%']);
    expect(container.querySelectorAll('[data-slot="sparkline"][aria-hidden="true"]')).toHaveLength(2);
  });

  it('names each card of the hover demo by its title alone, and its links go to their page', async () => {
    const { container } = await render(CardHoverDemo);
    const href = (name: string) => within(container).getByRole('link', { name }).getAttribute('href');
    expect([href('Invite your team'), href('Import your data')]).toEqual(['#invite', '#import']);
  });

  it('opens and closes the details of the expandable card from the keyboard', async () => {
    const { container } = await render(CardExpandableDemo);
    const trigger = within(container).getByRole('button', { name: 'Order details' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(within(container).queryByRole('button', { name: 'Track the parcel' })).toBeNull();
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(within(container).getByRole('button', { name: 'Track the parcel' })).toBeTruthy();
    await userEvent.keyboard('{Enter}');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
