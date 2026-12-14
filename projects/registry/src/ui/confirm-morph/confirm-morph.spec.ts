import { Component, PLATFORM_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { onTestFinished } from 'vitest';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog/dialog';
import {
  ConfirmMorph,
  ConfirmMorphActions,
  ConfirmMorphCancel,
  ConfirmMorphConfirm,
  ConfirmMorphQuestion,
  ConfirmMorphTrigger,
  type ConfirmMorphChange,
} from './confirm-morph';

const PARTS = [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger];
const ANSWERS = `
  <div t0ConfirmMorphActions>
    <span t0ConfirmMorphQuestion>Delete the project?</span>
    <button t0ConfirmMorphConfirm>Yes</button>
    <button t0ConfirmMorphCancel>No</button>
  </div>`;

@Component({
  imports: PARTS,
  template: `
    <div
      t0ConfirmMorph
      #morph="t0ConfirmMorph"
      [timeout]="timeout()"
      (confirm)="log.push('confirm')"
      (confirmingChange)="log.push($event ? 'asks' : 'rests')"
      (beforeConfirmingChange)="before($event)"
    >
      <button t0ConfirmMorphTrigger [disabled]="disabled()">Delete</button>
      ${ANSWERS}
    </div>
    <button (click)="morph.ask()">Ask from here</button>
    <button>Elsewhere</button>
  `,
})
class Page {
  readonly timeout = signal(0);
  readonly disabled = signal(false);
  readonly log: string[] = [];
  readonly reasons: string[] = [];
  refuses = false;

  before(change: ConfirmMorphChange): void {
    this.reasons.push(change.reason);
    if (this.refuses) change.cancel();
  }
}

const button = (name: string) => screen.getByRole('button', { name });
const asks = () => document.querySelector('[t0ConfirmMorph]')!.hasAttribute('data-confirming');

/** A page on a fake clock, with a person whose keys and presses take no time. */
async function open() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
  const user = userEvent.setup({ delay: null, advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
  const { fixture } = await render(Page);
  const wait = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    await fixture.whenStable();
  };
  return { user, page: fixture.componentInstance, wait };
}

describe('ConfirmMorph', () => {
  // jsdom lets focus into an `inert` element. The stylesheet hides the state that is out, so this does too.
  beforeEach(() => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = '[inert] { visibility: hidden }';
    onTestFinished(() => style.remove());
  });

  afterEach(() => vi.useRealTimers());

  it('asks in place, names the question, and gives focus to No', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Delete'));
    await wait(0);
    expect(page.log).toEqual(['asks']);
    expect(button('No')).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Delete the project?' })).toContainElement(button('Yes'));
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('confirms with the keyboard, and gives focus back to the trigger', async () => {
    const { user, page, wait } = await open();
    button('Delete').focus();
    await user.keyboard('{Enter}');
    await wait(0);
    await user.tab({ shift: true });
    expect(button('Yes')).toHaveFocus();
    await user.keyboard('{Enter}');
    await wait(0);
    expect(page.log).toEqual(['asks', 'rests', 'confirm']);
    expect(page.reasons).toEqual(['trigger-press', 'confirm-press']);
    expect(button('Delete')).toHaveFocus();
  });

  it('does not take the second click of a double click for an answer', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Delete'));
    await wait(120);
    await user.click(button('Yes'));
    expect(page.log).toEqual(['asks']);
    await wait(400);
    await user.click(button('Yes'));
    expect(page.log).toEqual(['asks', 'rests', 'confirm']);
  });

  it('confirms with two clicks that carry no pointer, as switch and voice control send', async () => {
    const { page, wait } = await open();
    button('Delete').click();
    await wait(0);
    button('Yes').click();
    expect(page.log).toEqual(['asks', 'rests', 'confirm']);
  });

  it.each([
    ['No', 'cancel-press', '{Enter}', 'Delete'],
    ['Escape', 'escape-key', '{Escape}', 'Delete'],
    ['Tab', 'focus-out', '{Tab}', 'Ask from here'],
  ])('goes back with %s', async (_how, reason, keys, focus) => {
    const { user, page, wait } = await open();
    await user.click(button('Delete'));
    await wait(0);
    await user.keyboard(keys);
    await wait(0);
    expect(page.log).toEqual(['asks', 'rests']);
    expect(page.reasons.at(-1)).toBe(reason);
    expect(button(focus)).toHaveFocus();
  });

  it('goes back with a press elsewhere, which keeps the focus', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Delete'));
    await wait(0);
    await user.click(button('Elsewhere'));
    await wait(0);
    expect(page.log).toEqual(['asks', 'rests']);
    expect(page.reasons.at(-1)).toBe('outside-press');
    expect(button('Elsewhere')).toHaveFocus();
  });

  it('goes back by itself after the timeout, and waits while the pointer is on it', async () => {
    const { user, page, wait } = await open();
    page.timeout.set(3000);
    await wait(0);
    await user.click(button('Delete'));
    await wait(10_000);
    expect(asks()).toBe(true);
    await user.unhover(document.querySelector('[t0ConfirmMorph]')!);
    await wait(2900);
    expect(asks()).toBe(true);
    await wait(200);
    expect(asks()).toBe(false);
    expect(page.reasons.at(-1)).toBe('timeout');
    expect(button('Delete')).toHaveFocus();
  });

  it('starts the timeout again with a key, and never ends without one', async () => {
    const { user, page, wait } = await open();
    button('Delete').focus();
    await user.keyboard('{Enter}');
    await wait(100_000);
    expect(asks()).toBe(true);
    page.timeout.set(3000);
    await wait(2000);
    await user.tab({ shift: true });
    await wait(2000);
    expect(asks()).toBe(true);
    await wait(1100);
    expect(asks()).toBe(false);
  });

  it('stays as it is when the app cancels the change, and confirms all the same', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Delete'));
    await wait(500);
    page.refuses = true;
    await user.click(button('No'));
    expect(asks()).toBe(true);
    await user.click(button('Yes'));
    await wait(0);
    expect(page.log).toEqual(['asks', 'confirm']);
    expect(asks()).toBe(true);
  });

  it('confirms once for a double click when the app keeps the question', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Delete'));
    await wait(500);
    page.refuses = true;
    await user.click(button('Yes'));
    await wait(120);
    await user.click(button('Yes'));
    expect(page.log).toEqual(['asks', 'confirm']);
    await wait(500);
    await user.click(button('Yes'));
    expect(page.log).toEqual(['asks', 'confirm', 'confirm']);
  });

  it('keeps the question while a press elsewhere is down, and says nothing once it is off the page', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Delete'));
    await wait(0);
    await user.pointer({ keys: '[MouseLeft>]', target: button('Elsewhere') });
    await wait(1000);
    expect(asks()).toBe(true);
    await user.pointer('[/MouseLeft]');
    await wait(0);
    expect(asks()).toBe(false);
    expect(page.reasons).toEqual(['trigger-press', 'outside-press']);
  });

  it('takes no focus when the app asks, and nothing while the trigger is disabled', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Ask from here'));
    await wait(0);
    expect(page.reasons).toEqual(['imperative']);
    expect(button('Ask from here')).toHaveFocus();
    await user.keyboard('{Escape}');
    page.disabled.set(true);
    await wait(500);
    await user.click(button('Delete'));
    expect(page.log).toEqual(['asks', 'rests']);
  });

  it('follows the app when it holds the state', async () => {
    const confirming = signal(false);
    const asked: boolean[] = [];
    const { fixture } = await render(
      `<div t0ConfirmMorph [confirming]="confirming()" (confirmingChange)="asked.push($event)"><button t0ConfirmMorphTrigger>Delete</button>${ANSWERS}</div>`,
      { imports: PARTS, componentProperties: { confirming, asked } },
    );
    button('Delete').click();
    await fixture.whenStable();
    expect([asked, asks()]).toEqual([[true], false]);
    confirming.set(true);
    await fixture.whenStable();
    expect(asks()).toBe(true);
  });

  it('asks at first with defaultConfirming, on the server too, and takes no focus', async () => {
    await render(`<div t0ConfirmMorph defaultConfirming><button t0ConfirmMorphTrigger>Delete</button>${ANSWERS}</div>`, {
      imports: PARTS,
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    expect(asks()).toBe(true);
    expect(button('No')).not.toHaveFocus();
  });

  it('takes Escape before the dialog around it', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Dialog><button t0DialogTrigger>Settings</button><div t0DialogContent><h2 t0DialogTitle>Settings</h2>
        <div t0ConfirmMorph><button t0ConfirmMorphTrigger>Delete</button>${ANSWERS}</div></div></ng-container>`,
      { imports: [...PARTS, Dialog, DialogContent, DialogTitle, DialogTrigger] },
    );
    await user.click(button('Settings'));
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await screen.findByRole('button', { name: 'No' });
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('button', { name: 'Delete' })).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    await user.keyboard('{Escape}');
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('lets an agent ask and answer by name, one step after the other', async () => {
    const agent = createAgent();
    const { fixture } = await render(Page);
    const labels = () => agent.snapshot().filter((entry) => !entry.offPage && entry.component === 'button').map((entry) => entry.label);
    const press = async (ref: string) => {
      const result = await agent.act({ steps: [{ ref, action: 'press' }] });
      expect(result.ok, result.error?.message).toBe(true);
      await fixture.whenStable();
    };
    expect(labels()).toContain('Delete');
    expect(agent.snapshot().map((entry) => entry.component)).not.toContain('confirm-morph');
    await press('Delete');
    expect(labels()).toEqual(expect.arrayContaining(['Yes', 'No']));
    await press('Yes');
    expect(fixture.componentInstance.log).toEqual(['asks', 'rests', 'confirm']);
  });
});
