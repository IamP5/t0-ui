import { PLATFORM_ID } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { ThemeSwitch, type ThemeMode } from './theme-switch';

const agent = createAgent();
const control = () => screen.getByRole('button', { name: 'Dark mode' });
const shown = () => [...document.querySelectorAll('.motion-swap > :not([data-swap="out"]) svg')].map((icon) => icon.children.length);

/** Puts a `startViewTransition` on the page that runs the update when `update()` is called, as a browser does a frame later. */
function stubTransitions() {
  const pending: (() => unknown)[] = [];
  const start = vi.fn((update: () => unknown) => {
    const done = new Promise<void>((resolve) => pending.push(() => Promise.resolve(update()).then(() => resolve())));
    return { updateCallbackDone: done, ready: Promise.reject(new Error('no pictures in jsdom')), finished: done };
  });
  Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start });
  return { start, update: () => pending.shift()!() };
}

describe('ThemeSwitch', () => {
  afterEach(() => {
    delete (document as { startViewTransition?: unknown }).startViewTransition;
  });

  it('is a toggle button named "Dark mode", pressed while the mode is dark', async () => {
    const { rerender, fixture } = await render(`<button t0ThemeSwitch [mode]="mode"></button>`, {
      imports: [ThemeSwitch],
      componentProperties: { mode: 'light' },
    });
    expect(control()).toHaveAttribute('aria-pressed', 'false');
    expect(control()).toHaveAttribute('type', 'button');
    expect(shown()).toEqual([2]);
    await rerender({ componentProperties: { mode: 'dark' } });
    await fixture.whenStable();
    expect(control()).toHaveAttribute('aria-pressed', 'true');
    expect(shown()).toEqual([1]);
  });

  it('asks for the other mode with a click, Space and Enter, and follows a two-way binding', async () => {
    const user = userEvent.setup();
    const seen: ThemeMode[] = [];
    const { fixture } = await render(`<button t0ThemeSwitch [(mode)]="mode" (modeChange)="seen.push($event)"></button>`, {
      imports: [ThemeSwitch],
      componentProperties: { mode: 'light' as ThemeMode, seen },
    });
    await user.click(control());
    await user.keyboard(' ');
    await user.keyboard('{Enter}');
    await fixture.whenStable();
    expect(seen).toEqual(['dark', 'light', 'dark']);
    expect(control()).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps the mode it is given while the app does not take the change', async () => {
    const change = vi.fn();
    await render(`<button t0ThemeSwitch mode="light" (modeChange)="change($event)"></button>`, {
      imports: [ThemeSwitch],
      componentProperties: { change },
    });
    await userEvent.click(control());
    await userEvent.click(control());
    expect(change.mock.calls).toEqual([['dark'], ['dark']]);
    expect(control()).toHaveAttribute('aria-pressed', 'false');
  });

  it('emits inside the view transition, and draws the new mode before the browser takes its picture', async () => {
    const { start, update } = stubTransitions();
    await render(`<p [class.dark]="mode === 'dark'">Page</p><button t0ThemeSwitch [(mode)]="mode"></button>`, {
      imports: [ThemeSwitch],
      componentProperties: { mode: 'light' as ThemeMode },
    });
    await userEvent.click(control());
    expect(start).toHaveBeenCalledOnce();
    expect(screen.getByText('Page')).not.toHaveClass('dark');
    await update();
    expect(screen.getByText('Page')).toHaveClass('dark');
    expect(control()).toHaveAttribute('aria-pressed', 'true');
    await vi.waitFor(() => expect(control()).not.toHaveAttribute('data-instant'));
  });

  it('asks for nothing when it is gone before the browser runs the change', async () => {
    const { update } = stubTransitions();
    const change = vi.fn();
    const { fixture } = await render(`<button t0ThemeSwitch mode="light" (modeChange)="change($event)"></button>`, {
      imports: [ThemeSwitch],
      componentProperties: { change },
    });
    await userEvent.click(control());
    fixture.destroy();
    await update();
    expect(change).not.toHaveBeenCalled();
  });

  it('asks for nothing while it is disabled', async () => {
    const change = vi.fn();
    await render(
      `<button t0ThemeSwitch mode="light" disabled (modeChange)="change($event)"></button>
       <button t0ThemeSwitch mode="light" disabled focusableWhenDisabled aria-label="Theme" (modeChange)="change($event)"></button>`,
      { imports: [ThemeSwitch], componentProperties: { change } },
    );
    const focusable = screen.getByRole('button', { name: 'Theme' });
    await userEvent.click(control());
    await userEvent.click(focusable);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(control()).toBeDisabled();
    expect(focusable).toHaveAttribute('aria-disabled', 'true');
    expect(change).not.toHaveBeenCalled();
  });

  it('draws its mode on the server', async () => {
    await render(`<button t0ThemeSwitch mode="dark"></button>`, {
      imports: [ThemeSwitch],
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    expect(control()).toHaveAttribute('aria-pressed', 'true');
    expect(shown()).toEqual([1]);
  });

  it('lets an agent find it by name and switch the mode', async () => {
    const { fixture } = await render(`<button t0ThemeSwitch [(mode)]="mode"></button>`, {
      imports: [ThemeSwitch],
      componentProperties: { mode: 'light' as ThemeMode },
    });
    const entry = agent.snapshot().find((item) => !item.offPage && item.label === 'Dark mode');
    expect([entry?.component, entry?.actions]).toEqual(['toggle', ['setPressed']]);
    const result = await agent.act({ steps: [{ ref: 'Dark mode', action: 'setPressed', args: [true] }] });
    expect(result.ok, result.error?.message).toBe(true);
    await fixture.whenStable();
    expect(control()).toHaveAttribute('aria-pressed', 'true');
  });
});
