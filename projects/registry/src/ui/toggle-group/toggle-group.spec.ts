import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createToggleGroupController, type ToggleGroupValueChange } from '@ui-sdk/angular/toggle';
import { ToggleGroup, ToggleGroupItem } from './toggle-group';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const imports = [ToggleGroup, ToggleGroupItem];
const item = (name: string) => screen.getByRole('button', { name });
const pressed = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent?.trim());

const formats = (group = '') => `
  <div t0ToggleGroup aria-label="Text formatting" ${group}>
    <button t0ToggleGroupItem value="bold">Bold</button>
    <button t0ToggleGroupItem value="italic">Italic</button>
    <button t0ToggleGroupItem value="underline">Underline</button>
  </div>`;

@Component({
  imports: [ToggleGroup, ToggleGroupItem, FormField],
  template: `
    <div t0ToggleGroup aria-label="Text formatting" multiple [formField]="editor.formats">
      <button t0ToggleGroupItem value="bold">Bold</button>
      <button t0ToggleGroupItem value="italic">Italic</button>
    </div>
    <button type="button">After</button>
  `,
})
class SignalFormHost {
  readonly model = signal({ formats: ['bold'], locked: false });
  readonly editor = form(this.model, (path) => disabled(path.formats, ({ valueOf }) => valueOf(path.locked)));
}

describe('ToggleGroup', () => {
  it('renders a named group of toggle buttons, none pressed by default', async () => {
    await render(formats(), { imports });
    const group = screen.getByRole('group', { name: 'Text formatting' });
    expect(group).toHaveAttribute('data-slot', 'toggle-group');
    expect(group).toHaveAttribute('data-orientation', 'horizontal');
    expect(group).not.toHaveAttribute('data-disabled');
    for (const name of ['Bold', 'Italic', 'Underline']) {
      expect(item(name)).toHaveAttribute('data-slot', 'toggle');
      expect(item(name)).toHaveAttribute('type', 'button');
      expect(item(name)).toHaveAttribute('aria-pressed', 'false');
      expect(item(name)).not.toHaveAttribute('aria-disabled');
    }
  });

  it('keeps one toggle pressed at a time, and unpresses the pressed one on a second press', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(formats(`[defaultValue]="['bold']" (valueChange)="change($event)"`), {
      imports,
      componentProperties: { change },
    });
    expect(pressed()).toEqual(['Bold']);
    await user.click(item('Italic'));
    expect(pressed()).toEqual(['Italic']);
    await user.click(item('Italic'));
    expect(pressed()).toEqual([]);
    expect(change.mock.calls).toEqual([[['italic']], [[]]]);
  });

  it('keeps the last toggle pressed when it is not deselectable', async () => {
    const user = userEvent.setup();
    await render(formats(`[defaultValue]="['bold']" [deselectable]="false"`), { imports });
    await user.click(item('Bold'));
    expect(pressed()).toEqual(['Bold']);
    await user.click(item('Underline'));
    expect(pressed()).toEqual(['Underline']);
  });

  it('keeps several toggles pressed with `multiple`, and reports them in document order', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(formats(`multiple (valueChange)="change($event)"`), { imports, componentProperties: { change } });
    await user.click(item('Underline'));
    await user.click(item('Bold'));
    expect(pressed()).toEqual(['Bold', 'Underline']);
    expect(item('Bold')).toHaveAttribute('data-pressed');
    expect(change).toHaveBeenLastCalledWith(['bold', 'underline']);
  });

  it('is one tab stop, moves focus with the arrow keys and presses with Space and Enter', async () => {
    const user = userEvent.setup();
    await render(`<button type="button">Before</button>${formats('multiple')}<button type="button">After</button>`, { imports });
    await user.tab();
    await user.tab();
    expect(item('Bold')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(item('Italic')).toHaveFocus();
    expect(pressed()).toEqual([]);
    await user.keyboard(' ');
    await user.keyboard('{End}{Enter}');
    expect(pressed()).toEqual(['Italic', 'Underline']);
    await user.keyboard('{ArrowDown}');
    expect(item('Underline')).toHaveFocus();
    await user.tab();
    expect(item('After')).toHaveFocus();
  });

  it('moves focus with ArrowDown and ArrowUp when vertical, and stops at the ends with `loop` off', async () => {
    const user = userEvent.setup();
    await render(formats(`orientation="vertical" [loop]="false"`), { imports });
    expect(screen.getByRole('group')).toHaveAttribute('data-orientation', 'vertical');
    expect(item('Bold')).toHaveAttribute('data-orientation', 'vertical');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(item('Bold')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Italic')).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(item('Bold')).toHaveFocus();
  });

  it('ignores presses on a disabled toggle, and keeps it reachable with the arrow keys', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0ToggleGroup aria-label="Text formatting" multiple>
         <button t0ToggleGroupItem value="bold">Bold</button>
         <button t0ToggleGroupItem value="italic" disabled>Italic</button>
       </div>`,
      { imports },
    );
    const italic = item('Italic');
    expect(italic).toHaveAttribute('aria-disabled', 'true');
    expect(italic).toHaveAttribute('data-disabled');
    expect(italic).not.toBeDisabled();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(italic).toHaveFocus();
    await user.keyboard(' ');
    await user.click(italic);
    expect(pressed()).toEqual([]);
  });

  it('ignores every press when the group is disabled', async () => {
    const user = userEvent.setup();
    await render(formats(`disabled [defaultValue]="['bold']"`), { imports });
    expect(screen.getByRole('group')).toHaveAttribute('data-disabled');
    expect(item('Italic')).toHaveAttribute('aria-disabled', 'true');
    await user.click(item('Italic'));
    await user.click(item('Bold'));
    expect(pressed()).toEqual(['Bold']);
  });

  it('follows a bound value, and keeps it when a change is canceled', async () => {
    const user = userEvent.setup();
    const seen: string[] = [];
    const before = (change: ToggleGroupValueChange) => {
      seen.push(`${change.reason} ${change.value.join('+')}`);
      if (change.value.includes('underline')) change.cancel();
    };
    const value = signal(['italic']);
    await render(formats(`multiple [(value)]="value" (beforeValueChange)="before($event)"`), {
      imports,
      componentProperties: { value, before },
    });
    expect(pressed()).toEqual(['Italic']);
    await user.click(item('Bold'));
    expect(value()).toEqual(['bold', 'italic']);
    await user.click(item('Underline'));
    expect(value()).toEqual(['bold', 'italic']);
    expect(pressed()).toEqual(['Bold', 'Italic']);
    expect(seen).toEqual(['item-press bold+italic', 'item-press bold+italic+underline']);
  });

  it('is set from anywhere through a controller', async () => {
    const controller = createToggleGroupController();
    await render(formats(`multiple [controller]="controller"`), { imports, componentProperties: { controller } });
    expect(controller.setValue(['bold', 'underline'])).toBe(true);
    expect(pressed()).toEqual(['Bold', 'Underline']);
    expect(controller.getValue()).toEqual(['bold', 'underline']);
  });

  it('gives its variant, size and spacing to every toggle', async () => {
    await render(formats(`variant="outline" size="sm" [spacing]="0"`), { imports });
    const group = screen.getByRole('group');
    expect(group).toHaveAttribute('data-variant', 'outline');
    expect(group).toHaveAttribute('data-size', 'sm');
    expect(group).toHaveAttribute('data-spacing', '0');
    expect(group.style.getPropertyValue('--gap')).toBe('0');
    for (const name of ['Bold', 'Italic', 'Underline']) {
      expect(item(name)).toHaveAttribute('data-variant', 'outline');
      expect(item(name)).toHaveAttribute('data-size', 'sm');
      expect(item(name)).toHaveAttribute('data-spacing', '0');
      expect(item(name)).toHaveClass('border', 'border-input', 'h-7', 'min-w-7');
    }
  });

  it('lets a toggle keep its own variant and size when the group sets none, and lets a user class win', async () => {
    await render(
      `<div t0ToggleGroup aria-label="View" class="gap-9">
         <button t0ToggleGroupItem value="list" variant="outline" size="lg" class="px-9">List</button>
         <button t0ToggleGroupItem value="grid">Grid</button>
       </div>`,
      { imports },
    );
    const group = screen.getByRole('group');
    expect(group).not.toHaveAttribute('data-variant');
    expect(group).not.toHaveAttribute('data-size');
    expect(group).toHaveAttribute('data-spacing', '2');
    expect(group.style.getPropertyValue('--gap')).toBe('2');
    expect(group).toHaveClass('gap-9');
    expect(group).not.toHaveClass('gap-[--spacing(var(--gap))]');
    expect(item('List')).toHaveAttribute('data-variant', 'outline');
    expect(item('List')).toHaveClass('border-input', 'h-9', 'px-9');
    expect(item('List')).not.toHaveClass('px-2.5');
    expect(item('Grid')).toHaveAttribute('data-variant', 'default');
    expect(item('Grid')).toHaveAttribute('data-size', 'default');
    expect(item('Grid')).not.toHaveClass('border');
  });

  it('gives press feedback from the motion tokens, not a fixed transition', async () => {
    await render(formats(), { imports });
    expect(item('Bold')).toHaveClass('motion-press');
    expect(item('Bold').className).not.toMatch(/transition-|duration-\d/);
  });

  it('binds a signal form field, marks it touched when focus leaves the group, and follows its disabled state', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(SignalFormHost);
    const host = fixture.componentInstance;
    expect(pressed()).toEqual(['Bold']);
    await user.tab();
    await user.keyboard('{ArrowRight} ');
    expect(host.model().formats).toEqual(['bold', 'italic']);
    expect(host.editor.formats().touched()).toBe(false);
    await user.tab();
    expect(item('After')).toHaveFocus();
    expect(host.editor.formats().touched()).toBe(true);

    host.model.update((model) => ({ ...model, formats: ['italic'], locked: true }));
    await fixture.whenStable();
    expect(pressed()).toEqual(['Italic']);
    expect(screen.getByRole('group')).toHaveAttribute('data-disabled');
    await user.click(item('Bold'));
    expect(host.model().formats).toEqual(['italic']);
  });

  it('lets an agent find the group and its toggles by name, and press them', async () => {
    const change = vi.fn();
    const sources: string[] = [];
    const before = (event: ToggleGroupValueChange) => sources.push(`${event.reason} ${event.source}`);
    await render(
      `<div t0ToggleGroup aria-label="Text formatting" multiple (valueChange)="change($event)" (beforeValueChange)="before($event)">
         <button t0ToggleGroupItem value="bold" aria-label="Toggle bold">B</button>
         <button t0ToggleGroupItem value="italic" aria-label="Toggle italic">I</button>
         <button t0ToggleGroupItem value="underline" aria-label="Toggle underline" disabled>U</button>
       </div>`,
      { imports, componentProperties: { change, before } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['toggle', 'Text formatting', ['setValue', 'toggle']],
      ['toggle', 'Toggle bold', ['setPressed']],
      ['toggle', 'Toggle italic', ['setPressed']],
      ['toggle', 'Toggle underline', []],
    ]);

    const one = await agent.act({ steps: [{ ref: 'Toggle bold', action: 'toggle' }] });
    expect(one.ok, one.error?.message).toBe(true);
    expect(change).toHaveBeenLastCalledWith(['bold']);
    expect(item('Toggle bold')).toHaveAttribute('aria-pressed', 'true');

    const two = await agent.act({ steps: [{ ref: 'Text formatting', action: 'toggle', args: ['italic'] }] });
    expect(two.ok, two.error?.message).toBe(true);
    expect(change).toHaveBeenLastCalledWith(['bold', 'italic']);
    expect(item('Toggle italic')).toHaveAttribute('aria-pressed', 'true');

    const set = await agent.act({ steps: [{ ref: 'Text formatting', action: 'setValue', args: [['italic']] }] });
    expect(set.ok, set.error?.message).toBe(true);
    expect(change).toHaveBeenLastCalledWith(['italic']);
    expect(item('Toggle bold')).toHaveAttribute('aria-pressed', 'false');
    expect(item('Toggle italic')).toHaveAttribute('aria-pressed', 'true');
    expect(new Set(sources.map((source) => source.split(' ')[1]))).toEqual(new Set(['agent']));

    const refused = await agent.act({ steps: [{ ref: 'Text formatting', action: 'toggle', args: ['underline'] }] });
    expect(refused.ok).toBe(false);
    expect(item('Toggle underline')).toHaveAttribute('aria-pressed', 'false');
  });
});
