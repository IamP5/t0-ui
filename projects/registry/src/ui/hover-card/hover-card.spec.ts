import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { HoverCardOpenChange } from '@ui-sdk/angular/hover-card';
import { settle } from '@ui-sdk/core/testing';
import { PopupLazy } from '@/lib/popup';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './hover-card';
import { scaled } from '../../../testing/timeouts';

const imports = [HoverCard, HoverCardContent, HoverCardTrigger, PopupLazy];

const profile = ({ root = '[delay]="0" [closeDelay]="0"', trigger = '', content = '' } = {}) => `
  <ng-container t0HoverCard ${root}>
    <a t0HoverCardTrigger href="#nextjs" ${trigger}>@nextjs</a>
    <div t0HoverCardContent ${content}>
      <ng-container *t0PopupLazy>The React Framework</ng-container>
    </div>
  </ng-container>`;

const card = () => document.querySelector<HTMLElement>('[data-slot="hover-card-content"]')!;
const away = { target: document.body, coords: { clientX: 500, clientY: 500 } };

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('HoverCard', () => {
  it('keeps the trigger a plain link and the closed card hidden and empty', async () => {
    await render(profile(), { imports });
    const link = screen.getByRole('link', { name: '@nextjs' });
    expect(link).toHaveAttribute('href', '#nextjs');
    expect(link).toHaveAttribute('data-slot', 'hover-card-trigger');
    expect(link).not.toHaveAttribute('aria-expanded');
    expect(link).not.toHaveAttribute('data-variant');
    expect(card()).not.toBeVisible();
    expect(card()).toBeEmptyDOMElement();
  });

  it('opens under the pointer without moving focus, renders its lazy content, and closes when the pointer leaves', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    await user.hover(screen.getByRole('link', { name: '@nextjs' }));
    await waitFor(() => expect(card()).toBeVisible());
    expect(card()).toHaveTextContent('The React Framework');
    expect(screen.getByRole('link', { name: '@nextjs' })).toHaveAttribute('data-open');
    expect(document.body).toHaveFocus();

    await user.pointer(away);
    await waitFor(() => expect(card()).not.toBeVisible());
    expect(card()).toHaveTextContent('The React Framework');
  });

  it('opens on keyboard focus, and Escape closes it while focus stays on the link', async () => {
    const user = userEvent.setup();
    await render(profile(), { imports });
    await user.tab();
    const link = screen.getByRole('link', { name: '@nextjs' });
    expect(link).toHaveFocus();
    await waitFor(() => expect(card()).toBeVisible());

    await user.keyboard('{Escape}');
    await waitFor(() => expect(card()).not.toBeVisible());
    expect(link).toHaveFocus();
  });

  it('waits for the ui-sdk delay when `delay` is not bound', async () => {
    const user = userEvent.setup();
    await render(profile({ root: '' }), { imports });
    await user.hover(screen.getByRole('link', { name: '@nextjs' }));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(card()).not.toBeVisible();
    await waitFor(() => expect(card()).toBeVisible(), { timeout: scaled(3000) });
  });

  it('never opens when disabled', async () => {
    const user = userEvent.setup();
    await render(profile({ root: '[delay]="0" disabled' }), { imports });
    await user.hover(screen.getByRole('link', { name: '@nextjs' }));
    await user.tab();
    await settle();
    expect(card()).not.toBeVisible();
  });

  it('reports each change with its reason, and a canceled change leaves the card closed', async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    let refuse = true;
    const before = (change: HoverCardOpenChange) => {
      changes.push(`${change.value} ${change.reason}`);
      if (refuse) change.cancel();
    };
    const opened = vi.fn();
    await render(profile({ root: '[delay]="0" [closeDelay]="0" (beforeOpenChange)="before($event)" (openChange)="opened($event)"' }), {
      imports,
      componentProperties: { before, opened },
    });
    const link = screen.getByRole('link', { name: '@nextjs' });
    await user.hover(link);
    await settle();
    expect(changes).toEqual(['true trigger-hover']);
    expect(opened).not.toHaveBeenCalled();
    expect(card()).not.toBeVisible();

    refuse = false;
    await user.pointer(away);
    await user.hover(link);
    await waitFor(() => expect(card()).toBeVisible());
    expect(opened).toHaveBeenLastCalledWith(true);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(card()).not.toBeVisible());
    expect(changes.at(-1)).toBe('false escape-key');
    expect(opened).toHaveBeenLastCalledWith(false);
  });

  it('draws the card with presence motion on the side it is given, and lets a user class win', async () => {
    await render(profile({ root: 'defaultOpen', content: 'side="right" align="start" class="w-80"' }), { imports });
    await settle();
    expect(card()).toHaveClass('motion-presence', 'motion-zoom', 'bg-popover', 'text-popover-foreground', 'w-80');
    expect(card()).not.toHaveClass('w-64');
    expect(card()).toHaveAttribute('data-side', 'right');
    expect(card()).toHaveAttribute('data-align', 'start');
  });

  it('gives the link the look of a button only when it names a variant', async () => {
    await render(profile({ trigger: 'variant="link" size="sm"' }), { imports });
    const link = screen.getByRole('link', { name: '@nextjs' });
    expect(link).toHaveAttribute('data-variant', 'link');
    expect(link).toHaveAttribute('data-size', 'sm');
    expect(link).toHaveClass('underline-offset-4', 'h-7');
  });

  it('lets an agent find the card by its link, open it, read it and follow the link', async () => {
    const followed = vi.fn((event: Event) => event.preventDefault());
    const sources: string[] = [];
    await render(profile({ root: '(beforeOpenChange)="sources.push($event.source)"', trigger: '(click)="followed($event)"' }), {
      imports,
      componentProperties: { followed, sources },
    });
    await settle();
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => `${entry.component} ${entry.label}`)).toEqual(['hover-card @nextjs']);
    expect(entries[0]!.actions).toEqual(['setOpen', 'press']);

    const opened = await agent.act({ steps: [{ ref: '@nextjs', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    await waitFor(() => expect(card()).toBeVisible());
    expect(card()).toHaveTextContent('The React Framework');
    expect(sources).toEqual(['agent']);
    expect(agent.snapshot().find((entry) => entry.label === '@nextjs')).toMatchObject({ open: true, text: ['The React Framework'] });

    const pressed = await agent.act({ steps: [{ ref: '@nextjs', action: 'press' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    expect(followed).toHaveBeenCalledTimes(1);

    const closed = await agent.act({ steps: [{ ref: '@nextjs', action: 'setOpen', args: [false] }] });
    expect(closed.ok, closed.error?.message).toBe(true);
    await waitFor(() => expect(card()).not.toBeVisible());
  });
});
