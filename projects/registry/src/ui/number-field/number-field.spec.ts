import { Component, signal } from '@angular/core';
import { FormField, disabled, form, max, min, readonly } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createNumberInputController, type NumberInputValueChange } from '@ui-sdk/angular/number-input';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
} from './number-field';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
];
const box = `
  <div t0NumberInputGroup>
    <button t0NumberInputDecrement></button>
    <input t0NumberInputControl aria-label="Guests" />
    <button t0NumberInputIncrement></button>
  </div>`;
const field = (attributes = '') => `<div t0NumberInput ${attributes}>${box}</div>`;
const control = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Guests' });
const button = (name: 'Decrease' | 'Increase') => screen.getByRole<HTMLButtonElement>('button', { name });
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="number-input${name}"]`)!;

@Component({
  imports: [FormField, NumberInput, NumberInputControl, NumberInputDecrement, NumberInputGroup, NumberInputIncrement],
  template: `
    <div t0NumberInput [formField]="order.guests" [readOnly]="order.guests().readonly()" (beforeValueChange)="before($event)" (touch)="touches = touches + 1">${box}</div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  readonly model = signal<{ guests: number | null; locked: boolean; kept: boolean }>({ guests: 2, locked: false, kept: false });
  readonly order = form(this.model, (path) => {
    disabled(path.guests, ({ valueOf }) => valueOf(path.locked));
    readonly(path.guests, ({ valueOf }) => valueOf(path.kept));
    min(path.guests, 1);
    max(path.guests, 8);
  });
  readonly sources: string[] = [];
  touches = 0;
  refuse = false;

  before(change: NumberInputValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('NumberInput', () => {
  it('renders a named text field with the number, and two named buttons with an icon each', async () => {
    await render(field('[defaultValue]="2"'), { imports });
    expect(control()).toHaveValue('2');
    expect(control()).toHaveAttribute('data-slot', 'number-input-control');
    expect(control()).toHaveAttribute('inputmode', 'numeric');
    for (const name of ['Decrease', 'Increase'] as const) {
      expect(button(name)).toHaveAttribute('tabindex', '-1');
      expect(button(name).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('steps with the buttons, from the minimum when it is empty', async () => {
    const user = userEvent.setup();
    const values: (number | null)[] = [];
    await render(field('[min]="1" [max]="3" (valueChange)="values.push($event)"'), { imports, componentProperties: { values } });
    expect(control()).toHaveValue('');
    await user.click(button('Increase'));
    await user.click(button('Increase'));
    await user.click(button('Increase'));
    expect(values).toEqual([1, 2, 3]);
    expect(button('Increase')).toBeDisabled();
    await user.click(button('Decrease'));
    expect(control()).toHaveValue('2');
    expect(button('Increase')).toBeEnabled();
  });

  it('steps with the keys: arrows by one step, Page keys by ten, Alt by a tenth, Home and End to the ends', async () => {
    const user = userEvent.setup();
    await render(field('[defaultValue]="50" [min]="0" [max]="100"'), { imports });
    await user.tab();
    const seen: string[] = [];
    for (const key of ['{ArrowUp}', '{ArrowDown}{ArrowDown}', '{PageUp}', '{PageDown}{PageDown}', '{Shift>}{ArrowUp}{/Shift}', '{Alt>}{ArrowUp}{/Alt}', '{End}', '{Home}']) {
      await user.keyboard(key);
      seen.push(control().value);
    }
    expect(seen).toEqual(['51', '49', '59', '39', '49', '49.1', '100', '0']);
  });

  it('takes a typed number, and brings it into range when focus leaves', async () => {
    const user = userEvent.setup();
    const commits: (number | null)[] = [];
    await render(field('[defaultValue]="2" [max]="20" (valueCommit)="commits.push($event.value)"'), { imports, componentProperties: { commits } });
    await user.clear(control());
    await user.type(control(), '45');
    expect(commits).toEqual([]);
    await user.tab();
    expect(control()).toHaveValue('20');
    expect(commits).toEqual([20]);
  });

  it('shows and reads its format, and submits the plain number', async () => {
    const user = userEvent.setup();
    await render(
      `<form>${field('name="amount" locale="en-US" [defaultValue]="1234.5" [format]="dollars"')}<button type="reset">Reset</button></form>`,
      { imports, componentProperties: { dollars: { style: 'currency', currency: 'USD' } } },
    );
    const submitted = () => new FormData(document.querySelector('form')!).get('amount');
    expect(control()).toHaveValue('$1,234.50');
    expect(submitted()).toBe('1234.5');
    await user.clear(control());
    await user.type(control(), '$2,000{Enter}');
    expect(control()).toHaveValue('$2,000.00');
    expect(submitted()).toBe('2000');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await vi.waitFor(() => expect(submitted()).toBe('1234.5'));
    expect(control()).toHaveValue('$1,234.50');
  });

  it.each(['disabled', 'readOnly'])('keeps its value with %s', async (state) => {
    const user = userEvent.setup();
    await render(field(`[defaultValue]="2" ${state}`), { imports });
    await user.click(button('Increase'));
    await user.click(control());
    await user.keyboard('{ArrowUp}7{Enter}');
    expect(control()).toHaveValue('2');
  });

  it('keeps a canceled change out', async () => {
    const user = userEvent.setup();
    const before = (change: NumberInputValueChange) => change.value === 3 && change.cancel();
    await render(field('[defaultValue]="2" (beforeValueChange)="before($event)"'), { imports, componentProperties: { before } });
    await user.click(button('Increase'));
    expect(control()).toHaveValue('2');
    await user.click(button('Decrease'));
    expect(control()).toHaveValue('1');
  });

  it('is driven by a controller', async () => {
    const controller = createNumberInputController();
    const { fixture } = await render(field('[defaultValue]="2" [controller]="controller"'), { imports, componentProperties: { controller } });
    controller.increment({ large: true });
    await fixture.whenStable();
    expect(control()).toHaveValue('12');
    controller.focus();
    expect(control()).toHaveFocus();
  });

  it('takes a name and an icon of your own on a button', async () => {
    await render(
      `<div t0NumberInput><div t0NumberInputGroup><input t0NumberInputControl aria-label="Guests" /><button t0NumberInputIncrement aria-label="Mehr">+</button></div></div>`,
      { imports },
    );
    const more = screen.getByRole('button', { name: 'Mehr' });
    expect(more).toHaveTextContent('+');
    expect(more.querySelector('svg')).toBeNull();
  });

  it('hides the cursor of a scrub area until a drag, and draws an arrow in it', async () => {
    await render(`<div t0NumberInput><span t0NumberInputScrubArea orientation="vertical">Y<span t0NumberInputScrubAreaCursor></span></span>${box}</div>`, { imports });
    expect(slot('-scrub-area')).toHaveAttribute('data-orientation', 'vertical');
    expect(slot('-scrub-area-cursor')).not.toBeVisible();
    expect(slot('-scrub-area-cursor').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0NumberInput class="w-32 gap-4">
        <span t0NumberInputScrubArea class="cursor-grab">Y<span t0NumberInputScrubAreaCursor class="text-primary"></span></span>
        <div t0NumberInputGroup class="h-12 rounded-full">
          <button t0NumberInputDecrement class="size-8"></button>
          <input t0NumberInputControl aria-label="Guests" class="text-end" />
          <button t0NumberInputIncrement class="size-8"></button>
        </div>
      </div>`,
      { imports },
    );
    const parts: readonly (readonly [HTMLElement, string, string])[] = [
      [slot(''), 'w-32', 'w-full'],
      [slot('-scrub-area'), 'cursor-grab', 'cursor-ew-resize'],
      [slot('-scrub-area-cursor'), 'text-primary', 'text-foreground'],
      [slot('-group'), 'h-12', 'h-8'],
      [slot('-group'), 'rounded-full', 'rounded-lg'],
      [control(), 'text-end', 'text-start'],
      [button('Decrease'), 'size-8', 'size-6'],
      [button('Increase'), 'size-8', 'size-6'],
    ];
    for (const [element, has, lacks] of parts) {
      expect(element).toHaveClass(has);
      expect(element).not.toHaveClass(lacks);
    }
  });

  it('is named by the label of a field, and shows an error the field has', async () => {
    await render(
      `<div t0Field [invalid]="true"><div t0NumberInput><span t0NumberInputScrubArea><label t0FieldLabel>Age</label></span><div t0NumberInputGroup><input t0NumberInputControl /></div></div></div>`,
      { imports: [...imports, Field, FieldLabel] },
    );
    expect(screen.getByRole('textbox', { name: 'Age' })).toHaveAttribute('aria-invalid', 'true');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled change stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(control()).toHaveValue('2');
      await user.click(button('Increase'));
      expect(host.model().guests).toBe(3);
      host.model.update((value) => ({ ...value, guests: null }));
      await fixture.whenStable();
      expect(control()).toHaveValue('');
      host.model.update((value) => ({ ...value, guests: 5 }));
      await fixture.whenStable();
      host.refuse = true;
      await user.click(button('Increase'));
      expect(host.model().guests).toBe(5);
      expect(control()).toHaveValue('5');
    });

    it('takes the bounds of the form', async () => {
      const user = userEvent.setup();
      await render(SignalFormHost);
      await user.click(control());
      await user.keyboard('{End}');
      expect(control()).toHaveValue('8');
      expect(button('Increase')).toBeDisabled();
      await user.keyboard('{Home}');
      expect(control()).toHaveValue('1');
    });

    it('takes the disabled state from the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(control()).toBeDisabled();
      expect(button('Increase')).toBeDisabled();
    });

    it('is read-only with the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, kept: true }));
      await fixture.whenStable();
      expect(control()).toHaveAttribute('readonly');
    });

    it('touches the field when focus leaves it, not when a button steps it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.click(control());
      await user.click(button('Increase'));
      expect(host.touches).toBe(0);
      expect(host.order.guests().touched()).toBe(false);
      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(host.touches).toBe(1);
      expect(host.order.guests().touched()).toBe(true);
    });

    it('reports an agent change with source agent', async () => {
      const { fixture } = await render(SignalFormHost);
      const result = await agent.act({ steps: [{ ref: 'Guests', action: 'setValue', args: [7] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(fixture.componentInstance.model().guests).toBe(7);
      expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
    });
  });

  it('lets an agent find the field by name and set the number', async () => {
    await render(field('[defaultValue]="2" [min]="1" [max]="20"'), { imports });
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries()).toHaveLength(1);
    expect(entries()[0]).toMatchObject({ label: 'Guests', value: 2, actions: expect.arrayContaining(['setValue']) });
    const result = await agent.act({ steps: [{ ref: 'Guests', action: 'setValue', args: [12] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(control()).toHaveValue('12');
  });

  it.each(['disabled', 'readOnly'])('refuses an agent as it refuses a person: %s', async (state) => {
    await render(field(`[defaultValue]="2" ${state}`), { imports });
    await agent.act({ steps: [{ ref: 'Guests', action: 'setValue', args: [12] }] });
    expect(control()).toHaveValue('2');
  });
});
