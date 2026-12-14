import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { DatePickerValueChange } from '@ui-sdk/angular/date-picker';
import { settle } from '@ui-sdk/core/testing';
import { CalendarDay } from '@/components/ui/calendar/calendar';
import { Field, FieldControl, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
  createDatePickerController,
  type DatePickerValue,
} from './date-picker';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

const agent = createAgent();

const imports = [
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
  InputGroup,
  InputGroupAddon,
];
const buttons = `
  <div t0InputGroupAddon align="inline-end">
    <button t0DatePickerClear></button>
    <button t0DatePickerTrigger></button>
  </div>`;
/** A picker of October 2026, so no test reads the clock. */
const picker = (attributes = '', content = '<div t0DatePickerContent></div>') => `
  <div t0DatePicker today="2026-10-16" ${attributes}>
    <ng-template>
      <div t0InputGroup><input t0DatePickerInput aria-label="Due date" />${buttons}</div>
      ${content}
    </ng-template>
  </div>`;

const slot = <T extends HTMLElement>(name: string) => document.querySelector<T>(`[data-slot="date-picker${name && `-${name}`}"]`)!;
const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Due date' });
const trigger = () => slot<HTMLButtonElement>('trigger');
const day = (date: string) => document.querySelector<HTMLElement>(`[data-slot="calendar-day"][data-value="${date}"]:not([data-outside])`)!;
const months = () => screen.queryAllByRole('grid').map((grid) => grid.getAttribute('aria-label'));

async function open(user = userEvent.setup()) {
  await user.click(trigger());
  await settle();
  return user;
}

@Component({
  imports: [...imports, FormField],
  template: `
    <div t0DatePicker today="2026-10-16" [formField]="visit.date" (beforeValueChange)="before($event)" (touch)="touches = touches + 1">
      <ng-template>
        <div t0InputGroup><input t0DatePickerInput aria-label="Due date" />${buttons}</div>
        <div t0DatePickerContent></div>
      </ng-template>
    </div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  readonly model = signal<{ date: DatePickerValue; locked: boolean }>({ date: '2026-10-16', locked: false });
  readonly visit = form(this.model, (path) => {
    disabled(path.date, ({ valueOf }) => valueOf(path.locked));
  });
  readonly changes: string[] = [];
  touches = 0;
  refuse = false;

  before(change: DatePickerValueChange<DatePickerValue>) {
    this.changes.push(change.reason);
    if (this.refuse) change.cancel();
  }
}

describe('DatePicker', () => {
  it('draws the date in the format of its locale, and names the trigger by it', async () => {
    const { rerender } = await render(picker('defaultValue="2026-10-16" [locale]="locale"'), { imports, componentProperties: { locale: 'en-US' } });
    expect(field()).toHaveValue('10/16/2026');
    expect(trigger()).toHaveAccessibleName('Choose date, Friday, October 16, 2026');
    expect(slot('clear')).toHaveAccessibleName('Clear date');
    expect(trigger().querySelector('svg[lucideCalendar]')).toBeInTheDocument();
    await rerender({ componentProperties: { locale: 'de-DE' } });
    expect(field()).toHaveValue('16.10.2026');
  });

  it('reads what is typed on Enter, and keeps the date when the text is none', async () => {
    const user = userEvent.setup();
    const seen: DatePickerValue[] = [];
    await render(picker('(valueChange)="seen.push($event)"'), { imports, componentProperties: { seen } });
    await user.type(field(), '10/20/2026{Enter}');
    expect(seen).toEqual(['2026-10-20']);
    await user.clear(field());
    await user.type(field(), 'soon{Enter}');
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(seen).toEqual(['2026-10-20']);
  });

  it('builds the calendar when it first opens, on the month of the date, and closes on a pick', async () => {
    await render(picker('defaultValue="2026-11-05"'), { imports });
    expect(document.querySelector('[data-slot="calendar-grid"]')).toBeNull();
    const user = await open();
    expect(screen.getByRole('dialog')).toBe(slot('content'));
    expect(months()).toEqual(['November 2026']);
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(months()).toEqual(['December 2026']);
    await user.click(day('2026-12-24'));
    await settle();
    expect(field()).toHaveValue('12/24/2026');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveFocus();
  });

  it('opens on Alt and the Down arrow, and Escape closes it', async () => {
    const user = userEvent.setup();
    await render(picker(), { imports });
    await user.click(field());
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await settle();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    await settle();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('empties the field and puts focus in it, and hides Clear while there is nothing to clear', async () => {
    const user = userEvent.setup();
    await render(picker('defaultValue="2026-10-16"'), { imports });
    expect(slot('clear')).not.toHaveAttribute('data-empty');
    await user.click(slot('clear'));
    expect(field()).toHaveValue('');
    expect(field()).toHaveFocus();
    expect(slot('clear')).toHaveAttribute('data-empty');
    expect(slot('clear')).toHaveClass('data-empty:not-data-invalid:invisible');
  });

  it('offers Clear for a text that is no date, and takes the text away', async () => {
    const user = userEvent.setup();
    await render(picker(), { imports });
    expect(slot('clear')).not.toHaveAttribute('data-invalid');
    await user.type(field(), 'soon{Enter}');
    expect(slot('clear')).toHaveAttribute('data-invalid');
    await user.click(slot('clear'));
    expect(field()).toHaveValue('');
    expect(field()).not.toHaveAttribute('aria-invalid');
    expect(slot('clear')).not.toHaveAttribute('data-invalid');
  });

  it('draws the input as a field of its own, and in an input group as part of it', async () => {
    await render(
      `<div t0InputGroup>
        <div t0Popover defaultOpen>
          <button t0PopoverTrigger>Open</button>
          <div t0PopoverContent>${picker().replace('<div t0InputGroup>', '<p>').replace('</div>\n', '</p>\n').replace(buttons, '')}</div>
        </div>
      </div>
      <div t0DatePicker><ng-template><input t0DatePickerInput aria-label="Alone" /></ng-template></div>
      <div t0DatePicker><ng-template><div t0InputGroup><input t0DatePickerInput aria-label="Grouped" /></div></ng-template></div>`,
      { imports: [...imports, Popover, PopoverContent, PopoverTrigger] },
    );
    await settle();
    const boxes = [...document.querySelectorAll('[data-slot="date-picker-input"]')].map((input) => [input.getAttribute('aria-label'), input.classList.contains('border')]);
    expect(boxes).toEqual([['Due date', true], ['Alone', true], ['Grouped', false]]);
  });

  it('draws presets below the calendar, marks the chosen one, and disables one outside the limits', async () => {
    await render(
      picker(
        'defaultValue="2026-10-16" max="2026-10-31"',
        `<div t0DatePickerContent>
          <p>Closed on public holidays.</p>
          <button t0DatePickerPreset value="2026-10-16">Today</button>
          <button t0DatePickerPreset value="2026-10-23">In a week</button>
          <button t0DatePickerPreset value="2026-11-16">In a month</button>
        </div>`,
      ),
      { imports },
    );
    const user = await open();
    const preset = (name: string) => screen.getByRole('button', { name });
    expect(preset('Today')).toHaveAttribute('aria-pressed', 'true');
    expect(preset('In a week')).toHaveAttribute('aria-pressed', 'false');
    expect(preset('In a month')).toBeDisabled();
    // The presets have a row of their own, and other content follows it.
    const row = preset('Today').parentElement!;
    expect(row).toHaveClass('border-t');
    expect(row.previousElementSibling!.querySelector('[data-slot="calendar-grid"]')).toBeInTheDocument();
    expect(row.nextElementSibling).toHaveTextContent('Closed on public holidays.');
    await user.click(preset('In a week'));
    await settle();
    expect(field()).toHaveValue('10/23/2026');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the row of the presets out of the layout when there is none', async () => {
    await render(picker(), { imports });
    await open();
    const row = slot('content').querySelector('.border-t')!;
    expect(row).toHaveClass('empty:hidden');
    expect(row.matches(':empty') || [...row.childNodes].every((node) => node.nodeType === Node.COMMENT_NODE)).toBe(true);
  });

  it('takes a range from two fields and from two presses, over two months', async () => {
    const seen: DatePickerValue[] = [];
    await render(
      `<div t0DatePicker mode="range" [months]="2" today="2026-10-16" [defaultValue]="['2026-10-12', '2026-10-16']" (valueChange)="seen.push($event)">
        <ng-template>
          <div t0InputGroup>
            <input t0DatePickerInput aria-label="Arrival" /><input t0DatePickerInput end aria-label="Departure" />${buttons}
          </div>
          <div t0DatePickerContent></div>
        </ng-template>
      </div>`,
      { imports, componentProperties: { seen } },
    );
    const ends = () => ['Arrival', 'Departure'].map((name) => screen.getByRole<HTMLInputElement>('textbox', { name }).value);
    expect(ends()).toEqual(['10/12/2026', '10/16/2026']);
    const user = await open();
    expect(months()).toEqual(['October 2026', 'November 2026']);
    await user.click(day('2026-10-28'));
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    await user.click(day('2026-11-03'));
    await settle();
    expect(ends()).toEqual(['10/28/2026', '11/03/2026']);
    expect(seen.at(-1)).toEqual(['2026-10-28', '2026-11-03']);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('holds a typed date and the calendar to `min`, `max` and `unavailable`', async () => {
    const user = userEvent.setup();
    await render(
      picker('min="2026-10-05" max="2026-12-31" [unavailable]="closed"', '<div t0DatePickerContent captionLayout="dropdown"></div>'),
      { imports, componentProperties: { closed: [{ weekday: [0, 6] }] } },
    );
    await user.type(field(), '10/17/2026{Enter}');
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    await open(user);
    expect(day('2026-10-17')).toHaveAttribute('data-unavailable');
    expect(day('2026-10-02')).toHaveAttribute('data-disabled');
    const choice = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Month' });
    expect([...choice.options].filter((option) => !option.disabled).map((option) => option.text)).toEqual(['October', 'November', 'December']);
  });

  it('draws a day template, and passes it the cell', async () => {
    await render(
      picker(
        '',
        `<div t0DatePickerContent>
          <ng-template #day let-cell><td t0CalendarDay [value]="cell.date"><b>{{ cell.date.slice(-2) }}</b></td></ng-template>
        </div>`,
      ),
      { imports: [...imports, CalendarDay] },
    );
    await open();
    expect(day('2026-10-05').querySelector('b')).toHaveTextContent('05');
  });

  it('works from a button with no field', async () => {
    await render(
      `<div t0DatePicker today="2026-10-16" #picker="t0DatePicker">
        <ng-template>
          <button t0DatePickerTrigger variant="outline">{{ picker.state().value || 'Choose date' }}</button>
          <div t0DatePickerContent></div>
        </ng-template>
      </div>`,
      { imports },
    );
    expect(trigger()).toHaveClass('h-8', 'border-border');
    expect(trigger()).toHaveAttribute('data-empty');
    expect(trigger().querySelector('svg')).toBeNull();
    const user = await open();
    await user.click(day('2026-10-20'));
    await settle();
    expect(trigger()).toHaveTextContent('2026-10-20');
    expect(trigger()).not.toHaveAttribute('data-empty');
    expect(trigger()).toHaveFocus();
  });

  it('takes the label of a field on a button with `t0FieldControl`', async () => {
    const { rerender } = await render(
      `<div t0Field [disabled]="off">
        <label t0FieldLabel>Start date</label>
        <div t0DatePicker today="2026-10-16" defaultValue="2026-10-16">
          <ng-template><button t0DatePickerTrigger t0FieldControl variant="outline">October 16, 2026</button><div t0DatePickerContent></div></ng-template>
        </div>
      </div>`,
      { imports: [...imports, Field, FieldControl, FieldLabel], componentProperties: { off: false } },
    );
    const button = screen.getByRole('button', { name: /Start date/ });
    // Its name is the label, then the date. The slot is that of the field's control, as on any control that joins one.
    expect(button).toHaveAccessibleName(/^Start date/);
    await rerender({ componentProperties: { off: true } });
    expect(button).toBeDisabled();
  });

  it('describes the field with the format, or with your own text', async () => {
    await render(
      picker('', '<span t0DatePickerHint #hint="t0DatePickerHint">{{ own ? "Such as " + hint.state().example : "" }}</span>'),
      { imports, componentProperties: { own: true } },
    );
    expect(field()).toHaveAccessibleDescription(/^Such as 12\/31\/\d{4}$/);
  });

  it('writes the format in an empty hint', async () => {
    await render(picker('', '<span t0DatePickerHint></span>'), { imports });
    expect(slot('hint')).toHaveTextContent('MM/DD/YYYY');
    expect(field()).toHaveAccessibleDescription('MM/DD/YYYY');
  });

  it('takes its name and its disabled state from a field around it', async () => {
    const { rerender } = await render(`<div t0Field [disabled]="off"><label t0FieldLabel>Due date</label>${picker('defaultValue="2026-10-16"').replace('aria-label="Due date"', '')}</div>`, {
      imports: [...imports, Field, FieldLabel],
      componentProperties: { off: false },
    });
    expect(field()).toBeEnabled();
    await rerender({ componentProperties: { off: true } });
    for (const part of [field(), trigger(), slot('clear')]) expect(part).toBeDisabled();
  });

  it('submits an ISO date, and one name for each end of a range', async () => {
    await render(
      `<form>${picker('defaultValue="2026-10-16" name="due"')}
        <div t0DatePicker mode="range" startName="from" endName="to" [defaultValue]="['2026-10-12', '2026-10-16']">
          <ng-template><input t0DatePickerInput aria-label="From" /><input t0DatePickerInput end aria-label="To" /></ng-template>
        </div></form>`,
      { imports },
    );
    const data = [...new FormData(document.querySelector('form')!)];
    expect(data).toEqual([['due', '2026-10-16'], ['from', '2026-10-12'], ['to', '2026-10-16']]);
  });

  it('can be read and not changed when it is read-only', async () => {
    await render(picker('defaultValue="2026-10-16" readOnly'), { imports });
    expect(field()).toHaveAttribute('readonly');
    const user = await open();
    await user.click(day('2026-10-20'));
    expect(field()).toHaveValue('10/16/2026');
  });

  it('follows a controller', async () => {
    const controller = createDatePickerController();
    await render(picker('[controller]="controller"'), { imports, componentProperties: { controller } });
    controller.setValue('2026-10-31');
    await settle();
    expect(field()).toHaveValue('10/31/2026');
  });

  it('binds both ways to a signal of one date', async () => {
    const date = signal<string | null>('2026-10-16');
    await render(picker('[(value)]="date"'), { imports, componentProperties: { date } });
    await userEvent.setup().click(slot('clear'));
    expect(date()).toBeNull();
    date.set('2026-10-20');
    await settle();
    expect(field()).toHaveValue('10/20/2026');
  });

  it('puts your classes on the box', async () => {
    await render(picker('class="max-w-40 gap-4"'), { imports });
    expect(slot('')).toHaveClass('max-w-40', 'gap-4', 'flex-col');
    expect(slot('')).not.toHaveClass('gap-2');
    expect(slot('').parentElement).toHaveClass('contents!');
  });

  describe('in a Signal Form', () => {
    it('writes the date both ways, and keeps it when a change is canceled', async () => {
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(field()).toHaveValue('10/16/2026');
      const user = await open();
      await user.click(day('2026-10-20'));
      await settle();
      expect(host.model().date).toBe('2026-10-20');
      expect(host.changes).toEqual(['item-press']);
      host.refuse = true;
      await user.click(slot('clear'));
      expect(host.model().date).toBe('2026-10-20');
      expect(field()).toHaveValue('10/20/2026');
      host.model.update((value) => ({ ...value, date: null }));
      await fixture.whenStable();
      expect(field()).toHaveValue('');
    });

    it('touches the field when focus leaves the picker, not when it moves into the calendar', async () => {
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const user = userEvent.setup();
      await user.click(field());
      await open(user);
      expect(slot('content').contains(document.activeElement)).toBe(true);
      expect(host.touches).toBe(0);
      await user.keyboard('{Escape}');
      await settle();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
      expect(host.touches).toBe(1);
      expect(host.visit.date().touched()).toBe(true);
    });

    it('waits for the calendar to close, also where `container` puts it outside the picker', async () => {
      const frame = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
      const touch = vi.fn();
      await render(
        picker('[container]="container" (touch)="touch()"') + '<button>Next</button>',
        { imports, componentProperties: { container: document.body, touch } },
      );
      const user = await open();
      expect(slot('content').parentElement).toBe(document.body);
      const inside = document.activeElement as HTMLElement;
      expect(slot('content').contains(inside)).toBe(true);
      // Chromium says this when the day that has focus is taken away.
      inside.blur();
      await frame();
      expect(touch).not.toHaveBeenCalled();
      await user.keyboard('{Escape}');
      await settle();
      await user.click(screen.getByRole('button', { name: 'Next' }));
      await frame();
      expect(touch).toHaveBeenCalledTimes(1);
    });

    it('takes a text that is no date away when the field is reset', async () => {
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const user = userEvent.setup();
      await user.clear(field());
      await user.type(field(), 'soon{Enter}');
      expect(field()).toHaveAttribute('aria-invalid', 'true');
      host.visit.date().reset(null);
      await fixture.whenStable();
      expect(field()).toHaveValue('');
      await user.type(field(), 'soon{Enter}');
      host.visit.date().reset();
      await fixture.whenStable();
      expect([field().value, field().getAttribute('aria-invalid'), host.model().date]).toEqual(['', null, null]);
    });

    it('takes the disabled state from the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(field()).toBeDisabled();
      expect(trigger()).toBeDisabled();
    });
  });

  it('lets an agent find the picker by its label and set the date', async () => {
    await render(picker(), { imports });
    const entries = agent.snapshot().filter((entry) => entry.component === 'date-picker');
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ label: 'Due date', actions: expect.arrayContaining(['setValue']) });
    const result = await agent.act({ steps: [{ ref: 'Due date', action: 'setValue', args: ['2026-10-30'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(field()).toHaveValue('10/30/2026');
  });
});
