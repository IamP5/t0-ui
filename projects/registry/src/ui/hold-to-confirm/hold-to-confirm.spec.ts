import { Component, PLATFORM_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { onTestFinished } from 'vitest';
import { HoldToConfirm, HoldToConfirmProgress } from './hold-to-confirm';

@Component({
  imports: [HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div
      t0HoldToConfirm
      [variant]="variant()"
      [duration]="duration()"
      [disabled]="disabled()"
      (confirm)="log.push('confirm')"
    >
      <span t0HoldToConfirmProgress></span>
      Hold to delete
    </div>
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
/** The names of the buttons on show, beside the one of the page. */
const shown = () => screen.getAllByRole('button').map((element) => element.textContent!.trim()).filter((name) => name !== 'Elsewhere');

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

  it('confirms once when it is held to the end', async () => {
    const { page, press } = await open();
    await press(trigger(), 1000);
    expect(page.log).toEqual(['confirm']);
    expect(shown()).toEqual(['Hold to delete']);
  });

  it('does nothing after a press that is let go early, a click, a double click and one press of a key', async () => {
    const { user, page, press, wait } = await open();
    await press(trigger(), 100);
    await press(trigger(), 600);
    await wait(2000);
    await user.click(trigger());
    await user.dblClick(trigger());
    trigger().focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    // A click with no pointer, as a script sends it.
    trigger().click();
    await wait(2000);
    expect(page.log).toEqual([]);
    expect(shown()).toEqual(['Hold to delete']);
    expect(trigger()).toHaveFocus();
  });

  it.each(['Enter', ' '])('confirms once when the key %j is held, and keeps focus', async (key) => {
    const { user, page, wait } = await open();
    trigger().focus();
    await user.keyboard(`{${key}>}`);
    await wait(1000);
    await user.keyboard(`{/${key}}`);
    expect(page.log).toEqual(['confirm']);
    expect(trigger()).toHaveFocus();
  });

  it('never takes a press shorter than 400ms for a hold', async () => {
    const { page, press } = await open();
    page.duration.set(10);
    document.documentElement.dataset['motion'] = 'none';
    try {
      await press(trigger(), 380);
      expect(page.log).toEqual([]);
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

  it('does nothing while it is disabled', async () => {
    const { page, press, wait } = await open();
    page.disabled.set(true);
    await wait(50);
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    await press(trigger(), 1000);
    expect(page.log).toEqual([]);
  });

  it('runs back when it is let go early, and a new press goes on from what is left', async () => {
    const { user, page, wait } = await open();
    page.duration.set(2000);
    await wait(0);
    await user.pointer({ target: trigger(), keys: '[MouseLeft>]' });
    await wait(1200);
    await user.pointer({ target: trigger(), keys: '[/MouseLeft]' });
    await wait(60);
    const left = Number(trigger().style.getPropertyValue('--motion-progress'));
    expect(left).toBeGreaterThan(0.3);
    await user.pointer({ target: trigger(), keys: '[MouseLeft>]' });
    await wait(2000 * (1 - left) + 50);
    expect(page.log).toEqual(['confirm']);
    await user.pointer({ target: trigger(), keys: '[/MouseLeft]' });
  });

  it('draws the button at rest on the server', async () => {
    await render(Page, { providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(button('Hold to delete')).toBeVisible();
  });
});

describe('HoldToConfirm with a confirmedLabel', () => {
  beforeEach(() => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = '[inert] { visibility: hidden }';
    onTestFinished(() => style.remove());
  });
  const show = async (inputs: string, properties: object = {}) => {
    const user = userEvent.setup();
    const { fixture } = await render(
      `<div t0HoldToConfirm confirmedLabel="Deleted" ${inputs} (confirm)="log.push('confirm')">Hold to delete</div>`,
      { imports: [HoldToConfirm], componentProperties: { log: [] as string[], ...properties } },
    );
    const page = fixture.componentInstance as unknown as { log: string[]; confirmed: unknown };
    const confirm = async () => {
      trigger().focus();
      await user.pointer({ target: trigger(), keys: '[MouseLeft>]' });
      await vi.waitFor(() => expect(page.log).toHaveLength(1), { timeout: 3000 });
      await user.pointer({ target: trigger(), keys: '[/MouseLeft]' });
      await fixture.whenStable();
    };
    return { user, fixture, confirm, page };
  };
  const host = () => document.querySelector('[t0HoldToConfirm]')!;
  const said = () => [...document.querySelectorAll('[aria-live]')].map((region) => region.textContent).join('');

  it('shows it, keeps focus, says it and takes no press', async () => {
    const { user, page, confirm } = await show('');
    await confirm();
    expect(host()).toHaveAttribute('data-confirmed');
    expect(button('Deleted')).toHaveFocus();
    expect(button('Deleted')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('button', { name: 'Hold to delete' })).toBeNull();
    await vi.waitFor(() => expect(said()).toContain('Deleted'));
    await user.click(button('Deleted'));
    await user.keyboard('{Enter}');
    expect(page.log).toEqual(['confirm']);
  });

  it('goes back to rest when the app says so, with focus', async () => {
    const confirmed = signal(false);
    const { fixture, confirm } = await show('[confirmed]="confirmed()" (confirmedChange)="confirmed.set($event)"', { confirmed });
    await confirm();
    expect(confirmed()).toBe(true);
    confirmed.set(false);
    await fixture.whenStable();
    expect(host()).not.toHaveAttribute('data-confirmed');
    expect(button('Hold to delete')).toHaveFocus();
  });

  it('follows an app that owns the state and keeps it false', async () => {
    const { page, confirm } = await show('[confirmed]="false"');
    await confirm();
    expect(page.log).toEqual(['confirm']);
    expect(button('Hold to delete')).toBeVisible();
  });

  it('can open confirmed, and then takes no focus', async () => {
    await show('[confirmed]="true"');
    expect(button('Deleted')).toBeVisible();
    expect(document.body).toHaveFocus();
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
