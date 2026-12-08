// The variant demos of the bubble page, as a reader sees and uses them: each bubble with its variant and
// side, the reactions with their names, each pressable bubble or control doing what it shows, and each demo
// clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { BubbleAlignmentDemo } from './alignment-demo';
import { BubbleCollapsibleDemo } from './collapsible-demo';
import { BubbleGroupDemo } from './group-demo';
import { BubbleLinkButtonDemo } from './link-button-demo';
import { BubblePopoverDemo } from './popover-demo';
import { BubbleReactionsDemo } from './reactions-demo';
import { BubbleTooltipDemo } from './tooltip-demo';
import { BubbleVariantsDemo } from './variants-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

type Drawn = `${string} ${'start' | 'end'}`;

// Every bubble of each demo, in order, as `<variant> <align>`, and the names of its reaction rows.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, bubbles: readonly Drawn[], reactions: readonly string[]])[] = [
  [
    'bubble-variants',
    BubbleVariantsDemo,
    ['default start', 'secondary end', 'muted start', 'tinted end', 'outline start', 'destructive end', 'ghost start'],
    ['Reaction: thumbs up', 'Reaction: fire'],
  ],
  ['bubble-alignment', BubbleAlignmentDemo, ['muted start', 'default end'], []],
  ['bubble-group', BubbleGroupDemo, ['muted start', 'default end', 'default end', 'default end', 'muted start'], ['Reactions: eyes']],
  ['bubble-link-button', BubbleLinkButtonDemo, ['muted start', 'tinted end', 'tinted end', 'tinted end'], []],
  [
    'bubble-reactions',
    BubbleReactionsDemo,
    ['muted end', 'muted start', 'default end', 'destructive start'],
    ['Reactions: thumbs up, surprised', 'Reactions: eyes, rocket, and 2 more', 'Reactions: party popper, clapping hands'],
  ],
  ['bubble-collapsible', BubbleCollapsibleDemo, ['muted start', 'muted end'], []],
  ['bubble-tooltip', BubbleTooltipDemo, ['secondary start', 'default end'], []],
  ['bubble-popover', BubblePopoverDemo, ['default end', 'destructive start'], []],
];

const STATIC = new Set(['bubble-variants', 'bubble-alignment', 'bubble-group']);

const toastTitles =() => [...document.querySelectorAll('[data-slot="toast-title"]')].map((title) => title.textContent!.trim());

describe('bubble variant demos', () => {
  it.each(DEMOS)('%s draws its bubbles with their variant and side, and names its reactions', async (_key, demo, bubbles, reactions) => {
    const { container } = await render(demo);
    const drawn = [...container.querySelectorAll('[data-slot="bubble"]')].map(
      (bubble) => `${bubble.getAttribute('data-variant')} ${bubble.getAttribute('data-align')}`,
    );
    expect(drawn).toEqual(bubbles);
    const content = container.querySelectorAll('[data-slot="bubble"] > :is([data-slot="bubble-content"], [data-slot="button"])');
    expect(content).toHaveLength(bubbles.length);
    expect(within(container).queryAllByRole('img').map((row) => row.getAttribute('aria-label'))).toEqual(reactions);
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
      // A demo of plain bubbles has no control, so the bridge has nothing to list.
      if (STATIC.has(key)) expect(result.entries).toBe(0);
      else expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('puts the reaction row of the reactions demo on the side and corner each one names', async () => {
    const { container } = await render(BubbleReactionsDemo);
    const rows = [...container.querySelectorAll('[data-slot="bubble-reactions"]')];
    expect(rows.map((row) => `${row.getAttribute('data-side')} ${row.getAttribute('data-align')}`)).toEqual([
      'bottom start',
      'bottom end',
      'top start',
      'bottom end',
    ]);
  });

  it('draws the ghost bubble of the variants demo at full width, with its paragraphs and inline code', async () => {
    const { container } = await render(BubbleVariantsDemo);
    const ghost = container.querySelector('[data-variant="ghost"]')!;
    expect(ghost.classList).toContain('data-[variant=ghost]:max-w-full');
    expect(ghost.querySelectorAll('p')).toHaveLength(3);
    expect(ghost.querySelector('code')!.textContent).toBe('code');
  });

  it('shows a toast for each pressed reply of the link and button demo', async () => {
    const user = userEvent.setup();
    await render(BubbleLinkButtonDemo);
    const reply = screen.getByRole('button', { name: 'I forgot my password' });
    expect(reply.getAttribute('data-slot')).toBe('button');
    expect(reply.closest('[data-slot="bubble"]')!.getAttribute('data-variant')).toBe('tinted');
    await user.click(reply);
    await settle();
    expect(toastTitles()).toContain('You clicked forgot password');
  });

  it('shows a success toast when the action of the reactions demo is pressed', async () => {
    const user = userEvent.setup();
    await render(BubbleReactionsDemo);
    const yes = screen.getByRole('button', { name: 'Yes, run it' });
    expect(yes.closest('[data-slot="bubble-reactions"]')).not.toBeNull();
    await user.click(yes);
    await settle();
    expect(toastTitles()).toContain('You clicked yes, running command...');
  });

  it('shows the whole message of the collapsible demo and folds it again', async () => {
    const user = userEvent.setup();
    const { container } = await render(BubbleCollapsibleDemo);
    const message = () => container.querySelector('[data-slot="bubble"][data-align="end"] [data-slot="bubble-content"]')!.textContent!;
    expect(message()).toContain('...');
    expect(message()).not.toContain('choose their own focus treatment later');
    await user.click(screen.getByRole('button', { name: 'Show more' }));
    expect(message()).toContain('choose their own focus treatment later');
    const less = screen.getByRole('button', { name: 'Show less' });
    expect(less.getAttribute('aria-expanded')).toBe('true');
    await user.click(less);
    expect(message()).not.toContain('choose their own focus treatment later');
    expect(screen.getByRole('button', { name: 'Show more' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('names the read receipt of the tooltip demo by its tooltip, which keyboard focus opens', async () => {
    const user = userEvent.setup();
    const { container } = await render(BubbleTooltipDemo);
    const trigger = within(container).getByRole('button', { name: 'Read on Jan 5, 2026 at 4:32 PM' });
    const tooltip = container.querySelector<HTMLElement>(`[id="${trigger.getAttribute('aria-labelledby')}"]`)!;
    expect(tooltip.getAttribute('role')).toBe('tooltip');
    expect(tooltip.hidden).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await settle();
    expect(tooltip.hidden).toBe(false);
    await user.keyboard('{Escape}');
    await settle();
    expect(tooltip.hidden).toBe(true);
  });

  it('opens the error details of the popover demo and closes them on Escape', async () => {
    const user = userEvent.setup();
    await render(BubblePopoverDemo);
    const trigger = screen.getByRole('button', { name: 'Show error details' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const dialog = screen.getByRole('dialog', { name: 'Command failed with exit code 1' });
    expect(dialog.textContent).toContain('ENOENT: no such file or directory, open pnpm-lock.yaml');
    await user.keyboard('{Escape}');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });
});
