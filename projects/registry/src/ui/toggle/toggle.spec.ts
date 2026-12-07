import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createToggleController, type TogglePressedChange } from '@ui-sdk/angular/toggle';
import { Toggle } from './toggle';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Toggle', () => {
  it('renders a named toggle button, unpressed by default', async () => {
    await render(`<button t0Toggle>Bold</button>`, { imports: [Toggle] });
    const control = screen.getByRole('button', { name: 'Bold' });
    expect(control).toHaveAttribute('aria-pressed', 'false');
    expect(control).toHaveAttribute('data-slot', 'toggle');
    expect(control).toHaveAttribute('type', 'button');
    expect(control).not.toHaveAttribute('data-pressed');
    expect(control).not.toHaveAttribute('aria-disabled');
  });

  it('presses and unpresses with a click, Space and Enter, and keeps its name', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(`<button t0Toggle (pressedChange)="change($event)">Bold</button>`, {
      imports: [Toggle],
      componentProperties: { change },
    });
    const control = screen.getByRole('button', { name: 'Bold' });
    await user.click(control);
    expect(control).toHaveAttribute('aria-pressed', 'true');
    expect(control).toHaveAttribute('data-pressed');
    await user.keyboard(' ');
    expect(control).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard('{Enter}');
    expect(control).toHaveAttribute('aria-pressed', 'true');
    expect(change.mock.calls).toEqual([[true], [false], [true]]);
    expect(screen.getByRole('button', { name: 'Bold' })).toBe(control);
  });

  it('starts pressed with defaultPressed, and follows a bound pressed', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(
      `<button t0Toggle defaultPressed>Italic</button>
       <button t0Toggle [pressed]="on" (pressedChange)="on = $event">Underline</button>`,
      { imports: [Toggle], componentProperties: { on: false } },
    );
    expect(screen.getByRole('button', { name: 'Italic' })).toHaveAttribute('aria-pressed', 'true');
    const bound = screen.getByRole('button', { name: 'Underline' });
    await user.click(bound);
    expect(fixture.componentInstance.on).toBe(true);
    expect(bound).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps its state when a change is canceled', async () => {
    const user = userEvent.setup();
    const seen: TogglePressedChange['reason'][] = [];
    const before = (change: TogglePressedChange) => {
      seen.push(change.reason);
      change.cancel();
    };
    await render(`<button t0Toggle (beforePressedChange)="before($event)">Pin</button>`, {
      imports: [Toggle],
      componentProperties: { before },
    });
    const control = screen.getByRole('button', { name: 'Pin' });
    await user.click(control);
    expect(control).toHaveAttribute('aria-pressed', 'false');
    expect(seen).toEqual(['press']);
  });

  it('ignores presses and leaves the tab order when disabled', async () => {
    const user = userEvent.setup();
    await render(`<button t0Toggle disabled defaultPressed>Pin</button>`, { imports: [Toggle] });
    const control = screen.getByRole('button', { name: 'Pin' });
    expect(control).toBeDisabled();
    expect(control).toHaveAttribute('data-disabled');
    await user.click(control);
    expect(control).toHaveAttribute('aria-pressed', 'true');
  });

  it('stays focusable and still ignores presses with focusableWhenDisabled', async () => {
    const user = userEvent.setup();
    await render(`<button t0Toggle disabled focusableWhenDisabled>Pin</button>`, { imports: [Toggle] });
    const control = screen.getByRole('button', { name: 'Pin' });
    expect(control).not.toHaveAttribute('disabled');
    expect(control).toHaveAttribute('aria-disabled', 'true');
    await user.tab();
    expect(control).toHaveFocus();
    await user.keyboard(' ');
    expect(control).toHaveAttribute('aria-pressed', 'false');
  });

  it('is pressed from anywhere through a controller', async () => {
    const controller = createToggleController();
    await render(`<button t0Toggle aria-label="Star" [controller]="controller"></button>`, {
      imports: [Toggle],
      componentProperties: { controller },
    });
    expect(controller.toggle()).toBe(true);
    expect(screen.getByRole('button', { name: 'Star' })).toHaveAttribute('aria-pressed', 'true');
    expect(controller.isPressed()).toBe(true);
  });

  it('draws each variant and size, and lets a user class win', async () => {
    await render(
      `<button t0Toggle>Plain</button>
       <button t0Toggle variant="outline" size="sm" class="px-9">Outline</button>
       <button t0Toggle size="lg">Large</button>`,
      { imports: [Toggle] },
    );
    expect(screen.getByRole('button', { name: 'Plain' })).toHaveClass('bg-transparent', 'h-8', 'min-w-8', 'px-2.5');
    expect(screen.getByRole('button', { name: 'Plain' })).not.toHaveClass('border');
    const outline = screen.getByRole('button', { name: 'Outline' });
    expect(outline).toHaveClass('border', 'border-input', 'h-7', 'min-w-7', 'px-9');
    expect(outline).not.toHaveClass('px-2.5');
    expect(screen.getByRole('button', { name: 'Large' })).toHaveClass('h-9', 'min-w-9');
  });

  it('gives press feedback from the motion tokens, not a fixed transition', async () => {
    await render(`<button t0Toggle>Bold</button>`, { imports: [Toggle] });
    const control = screen.getByRole('button', { name: 'Bold' });
    expect(control).toHaveClass('motion-press');
    expect(control.className).not.toMatch(/transition-|duration-\d/);
  });

  it('lets an agent find it by name and press it', async () => {
    const change = vi.fn();
    const sources: string[] = [];
    const before = (event: TogglePressedChange) => sources.push(`${event.reason} ${event.source}`);
    await render(
      `<button t0Toggle aria-label="Toggle bookmark" (pressedChange)="change($event)" (beforePressedChange)="before($event)">Bookmark</button>`,
      { imports: [Toggle], componentProperties: { change, before } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['toggle', 'Toggle bookmark', ['setPressed']],
    ]);
    const control = screen.getByRole('button', { name: 'Toggle bookmark' });
    const on = await agent.act({ steps: [{ ref: 'Toggle bookmark', action: 'toggle' }] });
    expect(on.ok, on.error?.message).toBe(true);
    expect(change).toHaveBeenLastCalledWith(true);
    expect(control).toHaveAttribute('aria-pressed', 'true');
    const off = await agent.act({ steps: [{ ref: 'Toggle bookmark', action: 'setPressed', args: [false] }] });
    expect(off.ok, off.error?.message).toBe(true);
    expect(change).toHaveBeenLastCalledWith(false);
    expect(control).toHaveAttribute('aria-pressed', 'false');
    expect(sources).toEqual(['imperative agent', 'imperative agent']);
  });

  it('offers an agent no action on a disabled toggle, and refuses a press on it', async () => {
    await render(`<button t0Toggle disabled>Pin</button>`, { imports: [Toggle] });
    const entry = agent.snapshot().find((item) => !item.offPage && item.label === 'Pin');
    expect(entry?.actions).toEqual([]);
    await agent.act({ steps: [{ ref: 'Pin', action: 'toggle' }] });
    expect(screen.getByRole('button', { name: 'Pin' })).toHaveAttribute('aria-pressed', 'false');
  });
});
