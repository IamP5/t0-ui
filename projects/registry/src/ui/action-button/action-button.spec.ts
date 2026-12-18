import { Component, PLATFORM_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { ActionButton } from './action-button';

@Component({
  imports: [ActionButton],
  template: `
    @if (shown()) {
      <button
        t0ActionButton
        #button="t0ActionButton"
        [size]="size()"
        [arrow]="arrow()"
        [resetAfter]="resetAfter()"
        [disabled]="disabled()"
        (action)="$event.waitUntil(run())"
        (actionError)="log.push('error ' + $event)"
      >
        Save draft
      </button>
      <p>{{ button.status() }}</p>
    }
  `,
})
class Page {
  readonly shown = signal(true);
  readonly size = signal<'default' | 'icon'>('default');
  readonly arrow = signal(false);
  readonly resetAfter = signal(2400);
  readonly disabled = signal(false);
  readonly log: string[] = [];
  /** How the next action ends. */
  outcome: 'resolve' | 'reject' = 'resolve';
  runs = 0;

  run(): Promise<void> {
    this.runs++;
    const outcome = this.outcome;
    return new Promise((resolve, reject) => setTimeout(() => (outcome === 'resolve' ? resolve() : reject('offline')), 1000));
  }
}

const button = () => screen.getByRole('button');
const face = () => button().querySelector('[t0ActionSwapItem]:not([inert])')!.textContent!.trim();
const announced = () => [...document.querySelectorAll('[aria-live="polite"]')].map((region) => region.textContent).join('|');

async function open() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const user = userEvent.setup({ delay: null, advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
  const { fixture } = await render(Page);
  const wait = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    await fixture.whenStable();
  };
  return { user, page: fixture.componentInstance, wait };
}

describe('ActionButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('shows the work while the promise runs, then the success, then its label again', async () => {
    const { user, wait } = await open();
    expect(face()).toBe('Save draft');
    await user.click(button());
    await wait(0);
    expect(button()).toHaveAttribute('data-status', 'pending');
    expect(button()).toHaveAttribute('aria-busy', 'true');
    expect(face()).toBe('Saving');
    expect(screen.getByText('pending')).toBeVisible();
    await wait(1000);
    expect(button()).toHaveAttribute('data-status', 'success');
    expect(face()).toBe('Saved');
    expect(button()).toHaveAccessibleName('Saved');
    expect(button()).toHaveFocus();
    await wait(500);
    expect(announced()).toContain('Saved');
    await wait(1900);
    expect(button()).toHaveAttribute('data-status', 'idle');
    expect(face()).toBe('Save draft');
  });

  it('ignores a press while the promise runs', async () => {
    const { user, page, wait } = await open();
    await user.click(button());
    await wait(300);
    await user.click(button());
    await wait(0);
    expect(page.runs).toBe(1);
    expect(button()).toHaveAttribute('data-status', 'pending');
  });

  it('starts again from the success, and the reset counts from the new result', async () => {
    const { user, page, wait } = await open();
    await user.click(button());
    await wait(1000);
    await wait(2000);
    await user.click(button());
    await wait(0);
    expect(button()).toHaveAttribute('data-status', 'pending');
    await wait(1000);
    await wait(2000);
    expect(button()).toHaveAttribute('data-status', 'success');
    await wait(400);
    expect(button()).toHaveAttribute('data-status', 'idle');
    expect(page.runs).toBe(2);
  });

  it('keeps the success with a resetAfter of 0', async () => {
    const { user, page, wait } = await open();
    page.resetAfter.set(0);
    await wait(0);
    await user.click(button());
    await wait(1000);
    await wait(60_000);
    expect(button()).toHaveAttribute('data-status', 'success');
  });

  it('goes back to its label and emits the error when the promise rejects', async () => {
    const { user, page, wait } = await open();
    page.outcome = 'reject';
    await user.click(button());
    await wait(1000);
    expect(button()).toHaveAttribute('data-status', 'idle');
    expect(face()).toBe('Save draft');
    expect(page.log).toEqual(['error offline']);
    expect(announced()).not.toContain('Saved');
    page.outcome = 'resolve';
    await user.click(button());
    await wait(1000);
    expect(button()).toHaveAttribute('data-status', 'success');
    expect(page.log).toEqual(['error offline']);
  });

  it('runs with Enter and with Space, and keeps focus through the work', async () => {
    const { user, page, wait } = await open();
    button().focus();
    await user.keyboard('{Enter}');
    await wait(0);
    expect(button()).toHaveAttribute('data-status', 'pending');
    expect(button()).toHaveFocus();
    await wait(1000);
    await wait(2400);
    await user.keyboard(' ');
    await wait(0);
    expect(page.runs).toBe(2);
    expect(button()).toHaveFocus();
  });

  it('shows the success at once for an action that needs no promise', async () => {
    await render(`<button t0ActionButton (action)="0">Mark read</button>`, { imports: [ActionButton] });
    await userEvent.setup().click(button());
    expect(await screen.findByRole('button', { name: 'Saved' })).toHaveAttribute('data-status', 'success');
  });

  it('runs nothing while it is disabled', async () => {
    const { user, page, wait } = await open();
    page.disabled.set(true);
    await wait(0);
    await user.click(button());
    expect(button()).toBeDisabled();
    expect(page.runs).toBe(0);
  });

  it('draws the arrow in the label, and the spinner turns only while it works', async () => {
    const { user, page, wait } = await open();
    page.arrow.set(true);
    await wait(0);
    expect(button().querySelector('[data-value="idle"] > svg.lucide-arrow-right')).toHaveAttribute('data-icon', 'inline-end');
    const spinner = button().querySelector('[data-slot="spinner"]')!;
    expect(spinner).toHaveAttribute('data-paused');
    expect(button().querySelector('path.motion-draw')).toHaveAttribute('data-closed');
    await user.click(button());
    await wait(0);
    expect(spinner).not.toHaveAttribute('data-paused');
    await wait(1000);
    expect(spinner).toHaveAttribute('data-paused');
    expect(button().querySelector('path.motion-draw')).not.toHaveAttribute('data-closed');
  });

  it('draws the icons alone in an icon size, and keeps its aria-label', async () => {
    await render(`<button t0ActionButton size="icon" arrow aria-label="Send message" (action)="0"></button>`, { imports: [ActionButton] });
    expect(screen.getByRole('button', { name: 'Send message' }).textContent!.trim()).toBe('');
    await userEvent.setup().click(button());
    expect(await screen.findByRole('button', { name: 'Send message' })).toHaveAttribute('data-status', 'success');
  });

  it('takes the language of the app', async () => {
    await render(`<button t0ActionButton pendingLabel="Speichert" successLabel="Gespeichert" (action)="0">Speichern</button>`, {
      imports: [ActionButton],
    });
    await userEvent.setup().click(button());
    expect(await screen.findByRole('button', { name: 'Gespeichert' })).toBeVisible();
  });

  it('emits nothing after it left the page', async () => {
    const { user, page, wait } = await open();
    page.outcome = 'reject';
    await user.click(button());
    page.shown.set(false);
    await wait(5000);
    expect(page.log).toEqual([]);
  });

  // The count of every timer of the page says nothing here: ui-sdk and the test tools keep their own.
  it('clears the timer that would put its label back when it leaves the page', async () => {
    const { user, page, wait } = await open();
    const set = vi.spyOn(globalThis, 'setTimeout');
    const cleared = vi.spyOn(globalThis, 'clearTimeout');
    await user.click(button());
    await wait(1000);
    expect(face()).toBe('Saved');
    const at = set.mock.calls.findIndex(([, delay]) => delay === page.resetAfter());
    expect(at).toBeGreaterThan(-1);
    const timer = set.mock.results[at]!.value as unknown;
    expect(cleared).not.toHaveBeenCalledWith(timer);
    page.shown.set(false);
    await wait(0);
    expect(cleared).toHaveBeenCalledWith(timer);
  });

  it('draws the idle state on the server', async () => {
    await render(Page, { providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(button()).toHaveAttribute('data-status', 'idle');
  });

  it('lets an agent press it by name, and read that it saved', async () => {
    const agent = createAgent();
    const labels = () => agent.snapshot().filter((entry) => !entry.offPage && entry.component === 'button').map((entry) => entry.label);
    const { fixture } = await render(`<button t0ActionButton (action)="$event.waitUntil(save())">Save draft</button>`, {
      imports: [ActionButton],
      componentProperties: { save: () => Promise.resolve() },
    });
    expect(labels()).toEqual(['Save draft']);
    const result = await agent.act({ steps: [{ ref: 'Save draft', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(await screen.findByRole('button', { name: 'Saved' })).toBeVisible();
    await fixture.whenStable();
    expect(labels()).toEqual(['Saved']);
  });
});
