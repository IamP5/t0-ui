// The demos of the section about the date-picker component, as a reader uses them, and each one clean
// through ui-sdk's bridge (K5). date-picker-variants.spec.ts covers the demos of a date picker built by
// hand, above that section.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { DatePickerFieldDemo } from '../date-picker-demo';
import { DatePickerButtonDemo } from './button-demo';
import { DatePickerFormDemo } from './form-demo';
import { DatePickerLimitsDemo } from './limits-demo';
import { DatePickerPresetsDemo } from './presets-demo';
import { DatePickerRangeFieldDemo } from './range-field-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, months: readonly string[]])[] = [
  ['date-picker', DatePickerFieldDemo, ['October 2026']],
  ['date-picker-presets', DatePickerPresetsDemo, ['December 2026']],
  ['date-picker-range-field', DatePickerRangeFieldDemo, ['October 2026', 'November 2026']],
  ['date-picker-limits', DatePickerLimitsDemo, ['October 2026']],
  ['date-picker-button', DatePickerButtonDemo, ['December 2026']],
  ['date-picker-form', DatePickerFormDemo, ['December 2026']],
];

const day = (date: string) => document.querySelector<HTMLElement>(`[data-slot="calendar-day"][data-value="${date}"]:not([data-outside])`)!;
// By its directive: a trigger that is the control of a field has the slot of one.
const trigger = () => document.querySelector<HTMLButtonElement>('[t0DatePickerTrigger]')!;
const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });

async function open(user = userEvent.setup()) {
  await user.click(trigger());
  await settle();
  return user;
}

describe('demos of the date-picker component', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 6, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(DEMOS)('%s opens its calendar from its trigger and closes on Escape', async (_key, demo, months) => {
    await render(demo);
    const user = await open();
    expect(screen.getAllByRole('grid').map((grid) => grid.getAttribute('aria-label'))).toEqual(months);
    await user.keyboard('{Escape}');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger());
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

  it('counts the presets from today', async () => {
    await render(DatePickerPresetsDemo);
    expect(field('Remind me').value).toBe('12/07/2026');
    const user = await open();
    expect(screen.getByRole('button', { name: 'Tomorrow' }).getAttribute('aria-pressed')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'In a month' }));
    await settle();
    expect(field('Remind me').value).toBe('01/06/2027');
  });

  it('refuses a stay of more than two weeks', async () => {
    const user = userEvent.setup();
    await render(DatePickerRangeFieldDemo);
    await user.clear(field('Departure'));
    await user.type(field('Departure'), '10/30/2026{Enter}');
    expect(field('Departure').getAttribute('aria-invalid')).toBe('true');
    await user.clear(field('Departure'));
    await user.type(field('Departure'), '10/25/2026{Enter}');
    expect(field('Departure').getAttribute('aria-invalid')).not.toBe('true');
  });

  it('refuses a weekend, typed and picked', async () => {
    const user = userEvent.setup();
    await render(DatePickerLimitsDemo);
    await user.clear(field('Delivery day'));
    await user.type(field('Delivery day'), '10/17/2026{Enter}');
    expect(field('Delivery day').getAttribute('aria-invalid')).toBe('true');
    await open(user);
    expect(day('2026-10-17').hasAttribute('data-unavailable')).toBe(true);
  });

  it('writes the picked day in the button', async () => {
    await render(DatePickerButtonDemo);
    expect(screen.getByRole('button', { name: /Start date/ })).toBe(trigger());
    expect(trigger().hasAttribute('data-empty')).toBe(true);
    expect(trigger().textContent!.trim()).toBe('Choose date');
    const user = await open();
    await user.click(day('2026-12-16'));
    expect(trigger().textContent!.trim()).toBe('December 16, 2026');
  });

  it('asks for a day, and books the one picked', async () => {
    const user = userEvent.setup();
    const error = () => document.querySelector('[data-slot="field-error"]');
    const { container } = await render(DatePickerFormDemo);
    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(field('Day of the visit').getAttribute('aria-invalid')).toBe('true');
    expect(error()?.textContent!.trim()).toBe('Choose a day.');
    await open(user);
    await user.click(day('2026-12-16'));
    await settle();
    expect(error()).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Book' }));
    const booked = () => container.querySelector('p[role="status"]')!.textContent!.trim();
    expect(booked()).toBe('Booked for 2026-12-16.');
    // Text that is no date keeps the old day, which is not the one to book.
    await user.clear(field('Day of the visit'));
    await user.type(field('Day of the visit'), 'soon');
    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(booked()).toBe('');
    expect(error()?.textContent!.trim()).toBe('Enter a valid date.');
  });
});
