// The demos of the date picker page, as a reader uses them: each trigger opens its calendar, a day or a
// range picked there lands in the trigger or the field, the dropdowns and the typed text move the month,
// and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { DatePickerBasicDemo } from './basic-demo';
import { DatePickerDemo } from './demo-demo';
import { DatePickerDobDemo } from './dob-demo';
import { DatePickerInputDemo } from './input-demo';
import { DatePickerNaturalLanguageDemo } from './natural-language-demo';
import { DatePickerRangeDemo } from './range-demo';
import { DatePickerRtlDemo } from './rtl-demo';
import { DatePickerTimeDemo } from './time-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo, the name of the control that opens its calendar, and the months the calendar opens on. A trigger
// inside a field is a field control, named by the label and then its own text.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string, months: readonly string[]])[] = [
  ['date-picker-demo', DatePickerDemo, 'Pick a date', ['December 2026']],
  ['date-picker-basic', DatePickerBasicDemo, 'Date Pick a date', ['December 2026']],
  ['date-picker-range', DatePickerRangeDemo, 'Date Picker Range Jan 20, 2026 - Feb 09, 2026', ['January 2026', 'February 2026']],
  ['date-picker-dob', DatePickerDobDemo, 'Date of birth Select date', ['December 2026']],
  ['date-picker-input', DatePickerInputDemo, 'Select date', ['June 2025']],
  ['date-picker-time', DatePickerTimeDemo, 'Date Select date', ['December 2026']],
  ['date-picker-natural-language', DatePickerNaturalLanguageDemo, 'Select date', ['December 2026']],
  ['date-picker-rtl', DatePickerRtlDemo, 'اختر تاريخًا', ['ديسمبر 2026']],
];

const day = (date: string) => document.querySelector<HTMLElement>(`[data-slot="calendar-day"][data-value="${date}"]:not([data-outside])`)!;
const months = () => screen.getAllByRole('grid').map((grid) => grid.getAttribute('aria-label'));

async function open(name: string) {
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name });
  await user.click(trigger);
  await settle();
  return { user, trigger };
}

describe('date picker demos', () => {
  // The demos read today, as upstream's do: the parity clock's day.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 6, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(DEMOS)('%s opens its calendar from its trigger and closes on Escape', async (_key, demo, name, shownMonths) => {
    await render(demo);
    const { user, trigger } = await open(name);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(months()).toEqual(shownMonths);
    await user.keyboard('{Escape}');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('writes the picked day into the trigger of the lead demo', async () => {
    await render(DatePickerDemo);
    const { user, trigger } = await open('Pick a date');
    expect(trigger.getAttribute('data-empty')).toBe('true');
    await user.click(day('2026-12-16'));
    expect(trigger.textContent!.trim()).toBe('December 16, 2026');
    expect(trigger.getAttribute('data-empty')).toBe('false');
  });

  it('shows the range in its trigger and picks a new one with two presses', async () => {
    await render(DatePickerRangeDemo);
    const { user, trigger } = await open('Date Picker Range Jan 20, 2026 - Feb 09, 2026');
    await user.click(day('2026-01-05'));
    await user.click(day('2026-02-14'));
    expect(trigger.textContent!.trim()).toBe('Jan 05, 2026 - Feb 14, 2026');
  });

  it('turns the date of birth calendar with its dropdowns over a hundred years, and closes once a day is picked', async () => {
    await render(DatePickerDobDemo);
    const { user, trigger } = await open('Date of birth Select date');
    const years = [...(screen.getByRole('combobox', { name: 'Year' }) as HTMLSelectElement).options].map((option) => option.text);
    expect([years[0], years.at(-1)]).toEqual(['1926', '2026']);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Month' }), '3');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Year' }), '2020');
    expect(months()).toEqual(['March 2020']);
    await user.click(day('2020-03-15'));
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.textContent!.trim()).toBe('3/15/2020');
  });

  it('reads a typed date into the input demo, opens on the Down arrow, and writes the picked day back', async () => {
    const user = userEvent.setup();
    await render(DatePickerInputDemo);
    const field = screen.getByRole('textbox', { name: 'Subscription Date' }) as HTMLInputElement;
    expect(field.value).toBe('June 01, 2025');
    await user.clear(field);
    await user.type(field, 'July 4, 2025');
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(screen.getByRole('button', { name: 'Select date' }).getAttribute('aria-expanded')).toBe('true');
    expect(months()).toEqual(['July 2025']);
    expect(day('2025-07-04').hasAttribute('data-selected')).toBe(true);
    await user.click(day('2025-07-21'));
    expect(field.value).toBe('July 21, 2025');
    expect(screen.getByRole('button', { name: 'Select date' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('draws the time field beside the date', async () => {
    await render(DatePickerTimeDemo);
    expect((screen.getByLabelText('Time') as HTMLInputElement).value).toBe('10:30:00');
    expect(screen.getByRole('button', { name: 'Date Select date' })).toBeTruthy();
  });

  it('reads natural language dates into the schedule line', async () => {
    const user = userEvent.setup();
    const { container } = await render(DatePickerNaturalLanguageDemo);
    const line = () => container.querySelector('span.font-medium')!.textContent;
    const field = screen.getByRole('textbox', { name: 'Schedule Date' });
    expect(line()).toBe('December 08, 2026');
    for (const [text, date] of [
      ['tomorrow', 'December 07, 2026'],
      ['next month', 'January 06, 2027'],
      ['in 3 weeks', 'December 27, 2026'],
      ['March 3', 'March 03, 2026'],
    ] as const) {
      await user.clear(field);
      await user.type(field, text);
      expect(line()).toBe(date);
    }
    await user.type(field, ' and more');
    expect(line()).toBe('March 03, 2026');
  });

  it('draws the RTL demo right to left in Arabic, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    const { fixture } = await render(DatePickerRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    expect(screen.getByRole('button', { name: 'اختر تاريخًا' }).getAttribute('dir')).toBe('rtl');
    preview.language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    const { user, trigger } = await open('Pick a date');
    expect(trigger.getAttribute('dir')).toBe('ltr');
    await user.click(day('2026-12-16'));
    expect(trigger.textContent!.trim()).toBe('December 16, 2026');
  });
});
