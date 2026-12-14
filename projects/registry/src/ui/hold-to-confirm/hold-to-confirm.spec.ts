import { Component, PLATFORM_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog/dialog';
import { onTestFinished } from 'vitest';
import { HoldToConfirm, HoldToConfirmProgress } from './hold-to-confirm';

@Component({
  imports: [HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div
      t0HoldToConfirm
      #button="t0HoldToConfirm"
      [variant]="variant()"
      [duration]="duration()"
      [disabled]="disabled()"
      confirmLabel="Delete it"
      question="Delete the project?"
      (confirm)="log.push('confirm')"
      (cancel)="log.push('cancel')"
    >
      <span t0HoldToConfirmProgress></span>
      Hold to delete
    </div>
    <p>{{ button.armed() ? 'armed' : 'at rest' }}</p>
    <button>Elsewhere</button>
  `,
})
class Page {
  readonly variant = signal<'destructive' | 'secondary' | 'outline'>('destructive');
  readonly duration = signal<number | null>(null);
  readonly disabled = signal(false);
  readonly log: string[] = [];
}

const trigger = () => document.querySelector<HTMLElement>('[t0Hold]')!;
const button = (name: string) => screen.getByRole('button', { name });
const state = () => document.querySelector('p')!.textContent;

/** A page on a fake clock, with a person whose keys and presses take no time. */
async function open() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] });
  const user = userEvent.setup({ delay: null, advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
  const { fixture } = await render(Page);
  const page = fixture.componentInstance;
  const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  const press = async (element: HTMLElement, ms: number) => {
    await user.pointer({ target: element, keys: '[MouseLeft>]' });
    await wait(ms);
    await user.pointer({ target: element, keys: '[/MouseLeft]' });
    await wait(50);
  };
  return { user, page, wait, press };
}

describe('HoldToConfirm', () => {
  // jsdom lets focus into an `inert` element. The stylesheet hides the state that is out, so this does too.
  beforeEach(() => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = '[inert] { visibility: hidden }';
    onTestFinished(() => style.remove());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('confirms once when it is held to the end, and asks nothing', async () => {
    const { page, press } = await open();
    await press(trigger(), 1000);
    expect(page.log).toEqual(['confirm']);
    expect(state()).toBe('at rest');
  });

  it('does not confirm a short press: it asks, and gives focus to the safe choice', async () => {
    const { page, press } = await open();
    await press(trigger(), 100);
    expect(page.log).toEqual([]);
    expect(state()).toBe('armed');
    expect(button('Cancel')).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Delete the project?' })).toContainElement(button('Delete it'));
    expect(screen.queryByRole('button', { name: 'Hold to delete' })).toBeNull();
  });

  it('never takes a press shorter than 400ms for a hold', async () => {
    const { page, press } = await open();
    page.duration.set(10);
    document.documentElement.dataset['motion'] = 'none';
    try {
      await press(trigger(), 380);
      expect(page.log).toEqual([]);
      expect(state()).toBe('armed');
    } finally {
      delete document.documentElement.dataset['motion'];
    }
  });

  it('fills while it is held', async () => {
    const { user, wait } = await open();
    await user.pointer({ target: trigger(), keys: '[MouseLeft>]' });
    await wait(400);
    expect(trigger()).toHaveAttribute('data-holding');
    expect(Number(trigger().style.getPropertyValue('--motion-progress'))).toBeCloseTo(0.5, 1);
    await user.pointer({ keys: '[/MouseLeft]' });
  });

  it('confirms with two presses of a key, and gives focus back', async () => {
    const { user, page, wait } = await open();
    trigger().focus();
    await user.keyboard('{Enter}');
    await wait(50);
    expect(button('Cancel')).toHaveFocus();
    await user.tab();
    expect(button('Delete it')).toHaveFocus();
    await user.keyboard('{Enter}');
    await wait(50);
    expect(page.log).toEqual(['confirm']);
    expect(state()).toBe('at rest');
    expect(trigger()).toHaveFocus();
  });

  it('confirms with two clicks that carry no pointer, as switch and voice control send', async () => {
    const { page, wait } = await open();
    trigger().click();
    await wait(50);
    button('Delete it').click();
    expect(page.log).toEqual(['confirm']);
  });

  it('does not take the second click of a double click for an answer', async () => {
    const { user, page, wait } = await open();
    await user.click(trigger());
    await wait(120);
    await user.click(button('Delete it'));
    await wait(50);
    expect(page.log).toEqual([]);
    expect(state()).toBe('armed');
    await wait(400);
    await user.click(button('Delete it'));
    expect(page.log).toEqual(['confirm']);
  });

  it.each([
    ['the cancel button', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Enter}'), 'Hold to delete'],
    ['Escape', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}'), 'Hold to delete'],
    ['Tab', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Tab}{Tab}'), 'Elsewhere'],
    ['a press on another control', (user: ReturnType<typeof userEvent.setup>) => user.click(button('Elsewhere')), 'Elsewhere'],
  ])('goes back with %s, and says so once', async (_how, back, focus) => {
    const { user, page, press, wait } = await open();
    await press(trigger(), 100);
    await back(user);
    await wait(50);
    expect(page.log).toEqual(['cancel']);
    expect(state()).toBe('at rest');
    expect(button(focus)).toHaveFocus();
  });

  it('leaves a dialog around it open when Escape takes the question back', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Dialog>
        <button t0DialogTrigger>Settings</button>
        <div t0DialogContent>
          <h2 t0DialogTitle>Settings</h2>
          <div t0HoldToConfirm>Hold to delete</div>
        </div>
      </div>`,
      { imports: [Dialog, DialogContent, DialogTitle, DialogTrigger, HoldToConfirm] },
    );
    await user.click(button('Settings'));
    await user.click(await screen.findByRole('button', { name: 'Hold to delete' }));
    await vi.waitFor(() => expect(button('Cancel')).toHaveFocus());
    await user.keyboard('{Escape}');
    await vi.waitFor(() => expect(button('Hold to delete')).toHaveFocus());
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('does nothing while it is disabled, and takes the question back when it becomes so', async () => {
    const { page, press, wait } = await open();
    await press(trigger(), 100);
    page.disabled.set(true);
    await wait(50);
    expect(state()).toBe('at rest');
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    await press(trigger(), 1000);
    await press(trigger(), 100);
    expect(state()).toBe('at rest');
    expect(page.log).toEqual([]);
  });

  it('gives its variant to the button that confirms', async () => {
    const { page, press } = await open();
    page.variant.set('secondary');
    await press(trigger(), 100);
    expect(button('Delete it')).toHaveAttribute('data-variant', 'secondary');
    expect(button('Cancel')).toHaveAttribute('data-variant', 'outline');
  });

  it('draws the button at rest on the server', async () => {
    await render(Page, { providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(button('Hold to delete')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Delete it' })).toBeNull();
  });
});

describe('HoldToConfirm for an agent', () => {
  const agent = createAgent();
  const labels = () => agent.snapshot().filter((entry) => !entry.offPage).map(({ label, actions }) => [label, actions]);

  it('lists one button, and confirms with its action', async () => {
    const { fixture } = await render(Page);
    expect(labels()[0]).toEqual(['Hold to delete', ['confirm']]);
    const result = await agent.act({ steps: [{ ref: 'Hold to delete', action: 'confirm', args: [] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(fixture.componentInstance.log).toEqual(['confirm']);
  });

  it('asks the person first when the app marks it', async () => {
    const confirmed = vi.fn();
    await render(`<div t0HoldToConfirm data-agent-confirm="Deletes the project" (confirm)="confirmed()">Hold to delete</div>`, {
      imports: [HoldToConfirm],
      componentProperties: { confirmed },
    });
    const result = await agent.act({ steps: [{ ref: 'Hold to delete', action: 'confirm', args: [] }] });
    expect(result.ok).toBe(false);
    expect(result.error?.message).toContain('Deletes the project');
    expect(confirmed).not.toHaveBeenCalled();
  });
});
