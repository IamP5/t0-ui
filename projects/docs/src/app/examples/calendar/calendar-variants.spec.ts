// The variant demos of the calendar page, as a reader sees them: the month each one opens on and
// its selection, the behaviour each one shows, and each usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { CalendarBasicDemo } from './basic-demo';
import { CalendarBookedDatesDemo } from './booked-dates-demo';
import { CalendarCaptionDemo } from './caption-demo';
import { CalendarCustomDaysDemo } from './custom-days-demo';
import { CalendarPresetsDemo } from './presets-demo';
import { CalendarRangeDemo } from './range-demo';
import { CalendarRtlDemo } from './rtl-demo';
import { CalendarTimeDemo } from './time-demo';

// Every demo with the months it opens on and the days it selects, outside days left out.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, months: readonly string[], selected: readonly string[]])[] = [
  ['calendar-basic', CalendarBasicDemo, ['December 2026'], []],
  ['calendar-range', CalendarRangeDemo, ['January 2026', 'February 2026'], ['2026-01-12', '2026-02-11']],
  ['calendar-caption', CalendarCaptionDemo, ['December 2026'], []],
  ['calendar-presets', CalendarPresetsDemo, ['December 2026'], []],
  ['calendar-time', CalendarTimeDemo, ['December 2026'], ['2026-12-12']],
  ['calendar-booked-dates', CalendarBookedDatesDemo, ['January 2026'], ['2026-01-06']],
  ['calendar-custom-days', CalendarCustomDaysDemo, ['December 2026'], ['2026-12-08', '2026-12-18']],
  ['calendar-rtl', CalendarRtlDemo, ['ديسمبر 2026'], ['2026-12-06']],
];

const selected = (container: Element) =>
  [...container.querySelectorAll('[data-slot="calendar-day"][data-selected]:not([data-outside])')].map((day) =>
    day.getAttribute('data-value'),
  );
const ends = (dates: readonly (string | null)[]) => (dates.length > 1 ? [dates[0], dates.at(-1)] : dates);
const day = (container: Element, date: string) =>
  container.querySelector<HTMLElement>(`[data-slot="calendar-day"][data-value="${date}"]:not([data-outside])`)!;

describe('calendar variant demos', () => {
  // The demos read today, as upstream's do: the parity clock's day.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 6, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(DEMOS)('%s opens on its month with its selection', async (_key, demo, months, dates) => {
    const { container } = await render(demo);
    expect(screen.getAllByRole('grid').map((grid) => grid.getAttribute('aria-label'))).toEqual(months);
    expect(ends(selected(container))).toEqual(dates);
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

  it('selects a day in the basic calendar, and turns the month with Next', async () => {
    const user = userEvent.setup();
    const { container } = await render(CalendarBasicDemo);
    await user.click(day(container, '2026-12-16'));
    expect(selected(container)).toEqual(['2026-12-16']);
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('grid').getAttribute('aria-label')).toBe('January 2027');
  });

  it('picks a new range with two presses', async () => {
    const user = userEvent.setup();
    const { container } = await render(CalendarRangeDemo);
    await user.click(day(container, '2026-01-20'));
    await user.click(day(container, '2026-02-03'));
    expect(ends(selected(container))).toEqual(['2026-01-20', '2026-02-03']);
  });

  it('turns the caption calendar with its month and year dropdowns', async () => {
    const user = userEvent.setup();
    await render(CalendarCaptionDemo);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Month' }), '3');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Year' }), '2025');
    expect(screen.getByRole('grid').getAttribute('aria-label')).toBe('March 2025');
  });

  it('selects a preset day and shows its month', async () => {
    const user = userEvent.setup();
    const { container } = await render(CalendarPresetsDemo);
    expect(within(container).getAllByRole('button', { name: /^(Today|Tomorrow|In .*)$/ }).map((button) => button.textContent!.trim())).toEqual([
      'Today',
      'Tomorrow',
      'In 3 days',
      'In a week',
      'In 2 weeks',
    ]);
    await user.click(screen.getByRole('button', { name: 'In 2 weeks' }));
    expect(screen.getByRole('grid').getAttribute('aria-label')).toBe('December 2026');
    expect(selected(container)).toEqual(['2026-12-20']);
    await user.click(screen.getByRole('button', { name: 'Tomorrow' }));
    expect(selected(container)).toEqual(['2026-12-07']);
  });

  it('draws the start and end time fields with their labels', async () => {
    await render(CalendarTimeDemo);
    expect((screen.getByLabelText('Start Time') as HTMLInputElement).value).toBe('10:30:00');
    expect((screen.getByLabelText('End Time') as HTMLInputElement).value).toBe('12:30:00');
  });

  it('marks the booked days unavailable and keeps the selection off them', async () => {
    const user = userEvent.setup();
    const { container } = await render(CalendarBookedDatesDemo);
    const booked = [...container.querySelectorAll('[data-slot="calendar-day"][data-unavailable]')].map((cell) => cell.getAttribute('data-value'));
    expect(booked).toHaveLength(15);
    expect(ends(booked)).toEqual(['2026-01-12', '2026-01-26']);
    await user.click(day(container, '2026-01-14'));
    expect(selected(container)).toEqual(['2026-01-06']);
  });

  it('draws a price under each day of the month, and none under an outside day', async () => {
    const { container } = await render(CalendarCustomDaysDemo);
    expect(day(container, '2026-12-12').textContent!.replace(/\s+/g, ' ').trim()).toBe('12 $120');
    expect(day(container, '2026-12-14').textContent!.replace(/\s+/g, ' ').trim()).toBe('14 $100');
    const outside = container.querySelector('[data-slot="calendar-day"][data-outside]')!;
    expect(outside.querySelector('span span')).toBeNull();
  });

  it('draws the RTL demo right to left in Arabic, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    const { container, fixture } = await render(CalendarRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[data-slot="calendar"]')!;
    expect(root.closest('[dir]')!.getAttribute('dir')).toBe('rtl');
    expect(day(container, '2026-12-06').textContent!.trim()).toBe('6');

    preview.language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(root.closest('[dir]')!.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('grid').getAttribute('aria-label')).toBe('December 2026');
  });
});
