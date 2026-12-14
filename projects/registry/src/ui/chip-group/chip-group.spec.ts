import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createToggleGroupController, type ToggleGroupValueChange } from '@ui-sdk/angular/toggle';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Chip, ChipGroup } from './chip-group';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [Chip, ChipGroup];
const topics = (attributes = '') => `
  <div t0ChipGroup aria-label="Topics" ${attributes}>
    <button t0Chip value="design"><i data-show="selected"></i> Design</button>
    <button t0Chip value="motion"><i data-show="selected"></i> Motion</button>
    <button t0Chip value="color"><i data-show="selected"></i> Color</button>
  </div>`;
const chip = (name: string) => screen.getByRole('button', { name });
const selected = () =>
  screen
    .getAllByRole('button')
    .filter((element) => element.getAttribute('aria-pressed') === 'true')
    .map((element) => element.textContent!.trim());

@Component({
  imports: [...imports, FormField],
  template: `
    <div t0ChipGroup multiple aria-label="Days" [formField]="week.days" (beforeValueChange)="before($event)" (touch)="touches = touches + 1">
      <button t0Chip value="mon">Mon</button>
      <button t0Chip value="tue">Tue</button>
    </div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  readonly model = signal<{ days: string[]; locked: boolean }>({ days: ['mon'], locked: false });
  readonly week = form(this.model, (path) => disabled(path.days, ({ valueOf }) => valueOf(path.locked)));
  touches = 0;
  refuse = false;

  before(change: ToggleGroupValueChange) {
    if (this.refuse) change.cancel();
  }
}

describe('ChipGroup', () => {
  it('selects several chips with multiple, and gives their values in the order of the page', async () => {
    const user = userEvent.setup();
    const values: string[][] = [];
    await render(topics('multiple (valueChange)="values.push($event)"'), { imports, componentProperties: { values } });
    await user.click(chip('Color'));
    await user.click(chip('Design'));
    await user.click(chip('Color'));
    expect(values).toEqual([['color'], ['design', 'color'], ['design']]);
    expect(selected()).toEqual(['Design']);
  });

  it('moves one selection without multiple, and keeps it with deselectable off', async () => {
    const user = userEvent.setup();
    await render(topics(`[defaultValue]="['design']" [deselectable]="false"`), { imports });
    await user.click(chip('Motion'));
    await user.click(chip('Motion'));
    expect(selected()).toEqual(['Motion']);
  });

  it('is one tab stop, and the arrow keys move without selecting', async () => {
    const user = userEvent.setup();
    await render(`${topics('multiple')}<button>After</button>`, { imports });
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(chip('Motion')).toHaveFocus();
    expect(selected()).toEqual([]);
    await user.keyboard(' ');
    expect(selected()).toEqual(['Motion']);
    await user.tab();
    expect(chip('After')).toHaveFocus();
  });

  it('puts the marks of both states in one place before the text, and names the chip by its text', async () => {
    await render(`<button t0Chip><b data-show="idle"></b><i data-show="selected"></i> Bus <u></u></button>`, { imports });
    const marks = document.querySelector('i')!.parentElement!;
    expect([...marks.children].map((child) => child.localName)).toEqual(['b', 'i']);
    expect(chip('Bus').lastElementChild!.querySelector('u')).not.toBeNull();
    expect(chip('Bus').lastElementChild).toHaveTextContent('Bus');
  });

  it('works alone, without a group', async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    await render(`<button t0Chip defaultPressed (pressedChange)="seen.push($event)">Only mine</button>`, {
      imports,
      componentProperties: { seen },
    });
    await user.click(chip('Only mine'));
    expect(seen).toEqual([false]);
    expect(selected()).toEqual([]);
  });

  it('is driven by a controller', async () => {
    const controller = createToggleGroupController();
    const { fixture } = await render(topics('multiple [controller]="controller"'), { imports, componentProperties: { controller } });
    controller.setValue(['motion', 'color']);
    await fixture.whenStable();
    expect(selected()).toEqual(['Motion', 'Color']);
  });

  it('is named by the label of a field', async () => {
    await render(`<div t0Field><label t0FieldLabel>Kinds</label><div t0ChipGroup><button t0Chip value="a">A</button></div></div>`, {
      imports: [...imports, Field, FieldLabel],
    });
    expect(screen.getByRole('group', { name: 'Kinds' })).toHaveAttribute('data-slot', 'toggle-group');
  });

  it('lets a user class win on each part', async () => {
    await render(`<div t0ChipGroup aria-label="Side" class="gap-4"><button t0Chip value="left" class="h-10 rounded-none">Left</button></div>`, {
      imports,
    });
    expect(screen.getByRole('group')).toHaveClass('gap-4');
    expect(screen.getByRole('group')).not.toHaveClass('gap-2');
    expect(chip('Left')).toHaveClass('h-10', 'rounded-none');
    expect(chip('Left')).not.toHaveClass('h-7');
    expect(chip('Left')).not.toHaveClass('rounded-4xl');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled change stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(selected()).toEqual(['Mon']);
      await user.click(chip('Tue'));
      expect(host.model().days).toEqual(['mon', 'tue']);
      host.model.update((value) => ({ ...value, days: [] }));
      await fixture.whenStable();
      expect(selected()).toEqual([]);
      host.refuse = true;
      await user.click(chip('Tue'));
      expect([host.model().days, selected()]).toEqual([[], []]);
    });

    it('takes the disabled state from the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      for (const name of ['Mon', 'Tue']) expect(chip(name)).toHaveAttribute('aria-disabled', 'true');
    });

    it('touches the field when focus leaves the group, not when it moves between chips', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(host.touches).toBe(0);
      await user.tab();
      expect(host.touches).toBe(1);
      expect(host.week.days().touched()).toBe(true);
    });
  });

  it('lets an agent find the group by name and select chips by their values', async () => {
    await render(topics('multiple'), { imports });
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries().find((entry) => entry.label === 'Topics')?.actions).toContain('setValue');
    const result = await agent.act({ steps: [{ ref: 'Topics', action: 'setValue', args: [['motion', 'color']] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(selected()).toEqual(['Motion', 'Color']);
  });
});
