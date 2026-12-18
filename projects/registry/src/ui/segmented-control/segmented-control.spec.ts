import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createSegmentedControlController, type SegmentedControlValueChange } from '@ui-sdk/angular/segmented-control';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from './segmented-control';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem];
const range = (attributes = '', indicator = '') => `
  <div t0SegmentedControl aria-label="Range" ${attributes}>
    <span t0SegmentedControlIndicator ${indicator}></span>
    <button t0SegmentedControlItem value="day">Day</button>
    <button t0SegmentedControlItem value="week">Week</button>
    <button t0SegmentedControlItem value="month">Month</button>
  </div>`;
const control = () => screen.getByRole('radiogroup', { name: 'Range' });
const item = (name: string) => screen.getByRole('radio', { name });
const checked = () =>
  screen
    .getAllByRole('radio')
    .filter((element) => element.getAttribute('aria-checked') === 'true')
    .map((element) => element.getAttribute('value'));
const indicator = () => document.querySelector<HTMLElement>('[data-slot="segmented-control-indicator"]')!;
const PRESS = { button: 0, buttons: 1, isPrimary: true, pointerId: 1, pointerType: 'mouse' };
const pressedItems = () => [...document.querySelectorAll('[data-pressed]')].map((element) => element.getAttribute('value'));

@Component({
  imports: [...imports, FormField],
  template: `
    <div t0SegmentedControl aria-label="Plan" [formField]="signup.plan" (beforeValueChange)="before($event)" (touch)="touches = touches + 1">
      <span t0SegmentedControlIndicator></span>
      <button t0SegmentedControlItem value="free">Free</button>
      <button t0SegmentedControlItem value="pro">Pro</button>
    </div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  readonly model = signal<{ plan: string | null; locked: boolean }>({ plan: 'free', locked: false });
  readonly signup = form(this.model, (path) => disabled(path.plan, ({ valueOf }) => valueOf(path.locked)));
  readonly sources: string[] = [];
  touches = 0;
  refuse = false;

  before(change: SegmentedControlValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('SegmentedControl', () => {
  it('renders a named group with the default item checked, and an indicator that names nothing', async () => {
    const { getAllByRole } = await render(range('defaultValue="week"'), { imports });
    expect(control()).toHaveAttribute('data-slot', 'segmented-control');
    expect(control()).toHaveAttribute('data-size', 'default');
    expect(getAllByRole('radio')).toHaveLength(3);
    expect(checked()).toEqual(['week']);
    expect(item('Week')).toHaveAttribute('data-slot', 'segmented-control-item');
    expect(indicator()).toHaveAttribute('role', 'presentation');
    expect(indicator()).toBeEmptyDOMElement();
  });

  it('checks nothing without a default value, and shows the indicator once an item is checked', async () => {
    const user = userEvent.setup();
    await render(range(), { imports });
    expect(checked()).toEqual([]);
    expect(indicator()).not.toHaveAttribute('data-visible');
    await user.click(item('Day'));
    expect(checked()).toEqual(['day']);
    expect(indicator()).toHaveAttribute('data-visible');
  });

  it('checks an item with a click, Space and the arrow keys of both axes', async () => {
    const user = userEvent.setup();
    await render(range(), { imports });
    await user.tab();
    await user.keyboard(' ');
    expect(checked()).toEqual(['day']);
    await user.keyboard('{ArrowRight}');
    expect(checked()).toEqual(['week']);
    expect(item('Week')).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowLeft}');
    expect(checked()).toEqual(['month']);
    await user.click(item('Day'));
    expect(checked()).toEqual(['day']);
  });

  it('marks the item a pointer holds as pressed, until it lets go, and draws the indicator itself only for the chosen one', async () => {
    document.documentElement.style.setProperty('--motion-scale-press', '0.9');
    onTestFinished(() => void document.documentElement.style.removeProperty('--motion-scale-press'));
    const { fixture } = await render(range('defaultValue="day"'), { imports });
    for (const [name, value, drawn] of [['Day', 'day', true], ['Week', 'week', false]] as const) {
      fireEvent.pointerDown(item(name), PRESS);
      await fixture.whenStable();
      expect(pressedItems()).toEqual([value]);
      expect(indicator().style.getPropertyValue('--motion-indicator-width') !== '').toBe(drawn);
      fireEvent.pointerUp(item(name), PRESS);
      fireEvent.click(item(name));
      await vi.waitFor(() => expect(pressedItems()).toEqual([]));
      expect(indicator().style.getPropertyValue('--motion-indicator-width')).toBe('');
    }
    expect(checked()).toEqual(['week']);
  });

  it('marks the item Space holds as pressed, and checks it when Space goes up, as ui-sdk does', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(range('defaultValue="day"'), { imports });
    item('Day').focus();
    await user.keyboard('{ArrowRight}');
    await user.keyboard('[Space>]');
    await fixture.whenStable();
    expect(pressedItems()).toEqual(['week']);
    await user.keyboard('[/Space]');
    await fixture.whenStable();
    expect(pressedItems()).toEqual([]);
    expect(checked()).toEqual(['week']);
  });

  it('leaves the indicator to ui-sdk under a press with reduced motion', async () => {
    document.documentElement.setAttribute('style', '--motion-scale-press: 0.9; --motion-movement: 0;');
    onTestFinished(() => document.documentElement.removeAttribute('style'));
    const { fixture } = await render(range('defaultValue="day"'), { imports });
    fireEvent.pointerDown(item('Day'), PRESS);
    await fixture.whenStable();
    expect(pressedItems()).toEqual(['day']);
    expect(indicator().style.getPropertyValue('--motion-indicator-width')).toBe('');
  });

  it.each(['readOnly', 'disabled'])('is never pressed when %s', async (lock) => {
    const { fixture } = await render(range(`defaultValue="day" ${lock}`), { imports });
    fireEvent.pointerDown(item('Day'), PRESS);
    fireEvent.keyDown(item('Day'), { key: ' ' });
    await fixture.whenStable();
    expect(pressedItems()).toEqual([]);
  });

  it('keeps the page scrolling across a drag of the chosen item, and lets a long control scroll along its line', async () => {
    await render(range('defaultValue="day"'), { imports });
    expect(item('Day').className).toContain('data-checked:not-data-disabled:not-data-readonly:[touch-action:pan-y_pinch-zoom]');
    expect(control()).toHaveClass('overflow-x-auto', 'max-w-full', 'no-scrollbar', 'data-overflowing:data-[orientation=horizontal]:scroll-fade-x');
    // jsdom has no layout, so nothing overflows.
    expect(control()).not.toHaveAttribute('data-overflowing');
  });

  it('stops at the ends with loop off', async () => {
    const user = userEvent.setup();
    await render(range('defaultValue="month" [loop]="false"'), { imports });
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(checked()).toEqual(['month']);
    expect(item('Month')).toHaveFocus();
  });

  it('is one tab stop, on the checked item', async () => {
    const user = userEvent.setup();
    await render(`<button>Before</button>${range('defaultValue="month"')}<button>After</button>`, { imports });
    await user.tab();
    await user.tab();
    expect(item('Month')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it.each(['disabled', 'readOnly'])('keeps its value with %s', async (state) => {
    const user = userEvent.setup();
    await render(range(`defaultValue="day" ${state}`), { imports });
    await user.click(item('Month'));
    await user.keyboard('{ArrowRight}');
    expect(checked()).toEqual(['day']);
  });

  it('reports a change, and a canceled change stays out', async () => {
    const user = userEvent.setup();
    const values: (string | null)[] = [];
    let refuse = false;
    await render(range('(valueChange)="values.push($event)" (beforeValueChange)="before($event)"'), {
      imports,
      componentProperties: { values, before: (change: SegmentedControlValueChange) => refuse && change.cancel() },
    });
    await user.click(item('Month'));
    expect(values).toEqual(['month']);
    refuse = true;
    await user.click(item('Day'));
    expect(values).toEqual(['month']);
    expect(checked()).toEqual(['month']);
  });

  it('is driven by a controller', async () => {
    const controller = createSegmentedControlController();
    const { fixture } = await render(range('[controller]="controller"'), { imports, componentProperties: { controller } });
    controller.setValue('week');
    await fixture.whenStable();
    expect(checked()).toEqual(['week']);
    controller.focus();
    expect(item('Week')).toHaveFocus();
  });

  it('follows the item under the pointer with followHover, and goes back to the checked one', async () => {
    const user = userEvent.setup();
    await render(range('defaultValue="week"', 'followHover'), { imports });
    // jsdom measures nothing, so the boxes are written here. A child is measured from its offset parent.
    const boxes: Readonly<Record<string, number>> = { Day: 0, Week: 40, Month: 80 };
    for (const [name, left] of Object.entries(boxes)) {
      const element = item(name);
      Object.defineProperty(element, 'offsetLeft', { value: left });
      Object.defineProperty(element, 'offsetWidth', { value: 40 });
      element.getBoundingClientRect = () => new DOMRect(left, 0, 40, 20);
    }
    const left = () => (indicator() as HTMLElement).style.getPropertyValue('--segmented-control-indicator-left');
    await user.hover(item('Month'));
    await vi.waitFor(() => expect(left()).toBe('80px'));
    expect(checked()).toEqual(['week']);
    await user.unhover(item('Month'));
    await vi.waitFor(() => expect(left()).toBe('40px'));
  });

  it('submits the checked value under its name, and a reset goes back to the default', async () => {
    const user = userEvent.setup();
    await render(`<form>${range('name="range" defaultValue="day"')}<button type="reset">Reset</button></form>`, { imports });
    const value = () => new FormData(document.querySelector('form')!).get('range');
    await user.click(item('Month'));
    expect(value()).toBe('month');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await vi.waitFor(() => expect(value()).toBe('day'));
    expect(checked()).toEqual(['day']);
  });

  it('gives its size to the track and to every item', async () => {
    const { rerender } = await render(range('[size]="size"'), { imports, componentProperties: { size: 'sm' } });
    expect(control()).toHaveAttribute('data-size', 'sm');
    expect(control()).toHaveClass('data-[orientation=horizontal]:h-7');
    expect(item('Day')).toHaveClass('text-[0.8rem]');
    await rerender({ componentProperties: { size: 'lg' } });
    expect(control()).toHaveClass('data-[orientation=horizontal]:h-9');
    expect(item('Day')).toHaveClass('px-2.5', 'text-sm');
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0SegmentedControl aria-label="Side" class="h-12 w-full rounded-full">
        <span t0SegmentedControlIndicator class="rounded-full bg-primary"></span>
        <button t0SegmentedControlItem value="left" class="px-6">Left</button>
      </div>`,
      { imports },
    );
    const group = screen.getByRole('radiogroup', { name: 'Side' });
    expect(group).toHaveClass('h-12', 'w-full', 'rounded-full');
    expect(group).not.toHaveClass('w-fit');
    expect(group).not.toHaveClass('data-[orientation=horizontal]:h-8');
    expect(indicator()).toHaveClass('rounded-full', 'bg-primary');
    expect(indicator()).not.toHaveClass('bg-background');
    expect(item('Left')).toHaveClass('px-6');
    expect(item('Left')).not.toHaveClass('px-1.5');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled change stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(checked()).toEqual(['free']);
      await user.click(item('Pro'));
      expect(host.model().plan).toBe('pro');
      host.model.update((value) => ({ ...value, plan: 'free' }));
      await fixture.whenStable();
      expect(checked()).toEqual(['free']);
      host.refuse = true;
      await user.click(item('Pro'));
      expect(host.model().plan).toBe('free');
      expect(checked()).toEqual(['free']);
    });

    it('takes the disabled state from the form', async () => {
      const { fixture, getAllByRole } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      for (const element of getAllByRole('radio')) expect(element).toHaveAttribute('aria-disabled', 'true');
    });

    it('touches the field when focus leaves the control, not when it moves between items', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(item('Pro')).toHaveFocus();
      expect(host.touches).toBe(0);
      expect(host.signup.plan().touched()).toBe(false);
      await user.tab();
      expect(host.touches).toBe(1);
      expect(host.signup.plan().touched()).toBe(true);
    });

    it('reports an agent change with source agent', async () => {
      const { fixture } = await render(SignalFormHost);
      const result = await agent.act({ steps: [{ ref: 'Plan', action: 'setValue', args: ['Pro'] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(fixture.componentInstance.model().plan).toBe('pro');
      expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
    });
  });

  it('lets an agent find the control by name and choose an item by its text', async () => {
    await render(range('defaultValue="week"'), { imports });
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const found = entries().find((entry) => entry.label === 'Range');
    expect(found).toMatchObject({ value: 'week', actions: ['setValue'] });
    expect(found?.items?.map((entry) => entry.label)).toEqual(['Day', 'Week', 'Month']);
    const result = await agent.act({ steps: [{ ref: 'Range', action: 'setValue', args: ['Month'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(checked()).toEqual(['month']);
  });

  it('refuses an agent as it refuses a person: a disabled control, a disabled item and a read-only control', async () => {
    await render(
      `<div t0SegmentedControl aria-label="Locked" defaultValue="on" disabled>
        <button t0SegmentedControlItem value="on">On</button><button t0SegmentedControlItem value="off">Off</button>
      </div>
      <div t0SegmentedControl aria-label="Seats" defaultValue="front">
        <button t0SegmentedControlItem value="front">Front</button><button t0SegmentedControlItem value="back" disabled>Back</button>
      </div>
      <div t0SegmentedControl aria-label="Channel" defaultValue="stable" readOnly>
        <button t0SegmentedControlItem value="stable">Stable</button><button t0SegmentedControlItem value="nightly">Nightly</button>
      </div>`,
      { imports },
    );
    for (const [ref, label] of [['Locked', 'Off'], ['Seats', 'Back'], ['Channel', 'Nightly']]) {
      await agent.act({ steps: [{ ref: ref!, action: 'setValue', args: [label] }] });
    }
    expect(checked()).toEqual(['on', 'front', 'stable']);
  });

  it('is named by the label of a field, and shows an error the field has', async () => {
    await render(`<div t0Field [invalid]="true"><label t0FieldLabel>Billing</label><div t0SegmentedControl><button t0SegmentedControlItem value="monthly">Monthly</button></div></div>`, {
      imports: [...imports, Field, FieldLabel],
    });
    const group = screen.getByRole('radiogroup', { name: 'Billing' });
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group).toHaveClass('aria-invalid:ring-destructive/20');
  });
});
