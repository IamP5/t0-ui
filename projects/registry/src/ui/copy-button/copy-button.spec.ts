import { Component, PLATFORM_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { CopyButton } from './copy-button';

@Component({
  imports: [CopyButton],
  template: `
    @if (shown()) {
      <button
        t0CopyButton
        #button="t0CopyButton"
        [value]="value()"
        [size]="size()"
        [disabled]="disabled()"
        (copySuccess)="log.push('copied ' + $event)"
        (copyError)="log.push('failed ' + $event)"
      >
        Copy link
      </button>
      <p>{{ button.copied() ? 'check' : 'idle' }}</p>
    }
  `,
})
class Page {
  readonly shown = signal(true);
  readonly value = signal('one');
  readonly size = signal<'default' | 'icon'>('default');
  readonly disabled = signal(false);
  readonly log: string[] = [];
}

const button = (name: string) => screen.getByRole('button', { name });
const announced = () => [...document.querySelectorAll('[aria-live="polite"]')].map((region) => region.textContent).join('|');
const refuse = (error: Error) => vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(error);

/** A page on a fake clock, with the clipboard that user-event puts on it. */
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

describe('CopyButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('copies its value, says so for two seconds, and goes back', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Copy link'));
    await wait(0);
    expect(await navigator.clipboard.readText()).toBe('one');
    expect(page.log).toEqual(['copied one']);
    expect(button('Copied')).toHaveAttribute('data-copied', '');
    expect(button('Copied')).toHaveFocus();
    await wait(500);
    expect(announced()).toContain('Copied');
    await wait(1400);
    expect(screen.getByText('check')).toBeVisible();
    await wait(200);
    expect(button('Copy link')).not.toHaveAttribute('data-copied');
    expect(screen.getByText('idle')).toBeVisible();
  });

  it('copies the value it has at the press, and starts the two seconds again', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Copy link'));
    await wait(1500);
    page.value.set('two');
    await wait(0);
    await user.click(button('Copy link'));
    await wait(1500);
    expect(await navigator.clipboard.readText()).toBe('two');
    expect(page.log).toEqual(['copied one', 'copied two']);
    expect(button('Copied')).toBeVisible();
    await wait(600);
    expect(button('Copy link')).toBeVisible();
  });

  it('drops the check when it gets a new value, which is not on the clipboard', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Copy link'));
    await wait(200);
    page.value.set('two');
    await wait(0);
    expect(button('Copy link')).not.toHaveAttribute('data-copied');
    expect(screen.getByText('idle')).toBeVisible();
    page.value.set('one');
    await wait(0);
    expect(button('Copied')).toBeVisible();
  });

  it('stays as it is when the browser refuses the clipboard, says nothing, and emits the error', async () => {
    const { user, page, wait } = await open();
    refuse(new Error('denied'));
    await user.click(button('Copy link'));
    await wait(500);
    expect(page.log).toEqual(['failed Error: denied']);
    expect(button('Copy link')).not.toHaveAttribute('data-copied');
  });

  it('drops the check when a second press is refused', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Copy link'));
    await wait(100);
    refuse(new Error('denied'));
    await user.click(button('Copied'));
    await wait(0);
    expect(page.log).toEqual(['copied one', 'failed Error: denied']);
    expect(button('Copy link')).not.toHaveAttribute('data-copied');
  });

  it('emits an error on a page that has no clipboard', async () => {
    const { user, page, wait } = await open();
    const own = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    try {
      await user.click(button('Copy link'));
      await wait(0);
      expect(page.log).toHaveLength(1);
      expect(page.log[0]).toMatch(/^failed TypeError/);
    } finally {
      if (own) Object.defineProperty(navigator, 'clipboard', own);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('copies with Enter and with Space, and once for a key that stays down', async () => {
    const { user, page, wait } = await open();
    button('Copy link').focus();
    await user.keyboard('{Enter>5/}');
    await wait(0);
    expect(page.log).toEqual(['copied one']);
    await user.keyboard(' ');
    await wait(0);
    expect(page.log).toEqual(['copied one', 'copied one']);
  });

  it('copies nothing while it is disabled', async () => {
    const { user, page, wait } = await open();
    page.disabled.set(true);
    await wait(0);
    await user.click(button('Copy link'));
    expect(button('Copy link')).toBeDisabled();
    expect(page.log).toEqual([]);
  });

  it('draws the icons alone in an icon size, and is named Copy, then Copied', async () => {
    const { user, page, wait } = await open();
    page.size.set('icon');
    await wait(0);
    expect(button('Copy').textContent.trim()).toBe('');
    await user.click(button('Copy'));
    await wait(0);
    expect(button('Copied').querySelectorAll('svg')).toHaveLength(2);
  });

  it('keeps a name of its own, and takes the language of the app', async () => {
    const user = userEvent.setup();
    await render(
      `<button t0CopyButton value="a" size="icon" aria-label="Copy the key"></button>
       <button t0CopyButton value="b" copiedLabel="Kopiert">Kopieren</button>
       <button t0CopyButton value="c"></button>`,
      { imports: [CopyButton] },
    );
    await user.click(button('Copy the key'));
    expect(button('Copy the key')).toHaveAttribute('data-copied', '');
    await user.click(button('Kopieren'));
    expect(await screen.findByRole('button', { name: 'Kopiert' })).toHaveTextContent('Kopiert');
    expect(button('Copy')).toHaveTextContent('Copy');
  });

  it('emits nothing after the press took it off the page', async () => {
    const { user, page, wait } = await open();
    await user.click(button('Copy link'));
    await wait(0);
    page.log.length = 0;
    let settle = () => {};
    vi.spyOn(navigator.clipboard, 'writeText').mockReturnValueOnce(new Promise((resolve) => (settle = resolve)));
    await user.click(button('Copied'));
    page.shown.set(false);
    await wait(0);
    settle();
    await wait(3000);
    expect(page.log).toEqual([]);
  });

  it('draws the idle state on the server', async () => {
    await render(Page, { providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(button('Copy link')).not.toHaveAttribute('data-copied');
  });

  it('lets an agent press it by name, and read that it copied', async () => {
    const agent = createAgent();
    const labels = () => agent.snapshot().filter((entry) => !entry.offPage && entry.component === 'button').map((entry) => entry.label);
    userEvent.setup();
    const { fixture } = await render(Page);
    expect(labels()).toEqual(['Copy link']);
    const result = await agent.act({ steps: [{ ref: 'Copy link', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeVisible();
    expect(fixture.componentInstance.log).toEqual(['copied one']);
    expect(labels()).toEqual(['Copied']);
  });
});
