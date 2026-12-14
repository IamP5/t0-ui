import { Component, signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { CalendarValue, CalendarValueChange } from '@ui-sdk/angular/calendar';
import { agentEntries } from '../../../testing/agent';
import { Calendar, CalendarDay } from './calendar';

const agent = createAgent();

// Every calendar here shows October 2026 and takes the 28th as today, so no test reads the clock.
const FIXED = 'today="2026-10-28" defaultMonth="2026-10"';
const day = (name: string) => screen.getByRole('gridcell', { name });
const cell = (date: string) => document.body.querySelector<HTMLElement>(`[data-slot="calendar-day"][data-value="${date}"]`)!;
const selected = () =>
  [...document.body.querySelectorAll('[data-slot="calendar-day"][data-selected]:not([data-outside])')].map((element) =>
    element.getAttribute('data-value'),
  );

describe('Calendar', () => {
  it('draws a named month grid with weekday headers, a heading and Previous and Next', async () => {
    const { container } = await render(`<div t0Calendar aria-label="Appointment" ${FIXED}></div>`, { imports: [Calendar] });
    const root = container.querySelector('[data-slot="calendar"]')!;
    expect(root).toHaveAttribute('aria-label', 'Appointment');
    expect(root).toHaveAttribute('data-mode', 'single');
    // The name and the classes are on the ui-sdk calendar, one element below the host.
    expect(root.parentElement).toHaveAttribute('t0Calendar');
    expect(root.parentElement).not.toHaveAttribute('aria-label');
    expect(root.parentElement).toHaveClass('contents!');

    const grid = screen.getByRole('grid', { name: 'October 2026' });
    expect(grid).toHaveAttribute('data-slot', 'calendar-grid');
    expect(screen.getByRole('heading', { name: 'October 2026' })).toBeInTheDocument();
    const headers = within(grid).getAllByRole('columnheader');
    // The header shows two letters and is named by the full weekday.
    expect(headers.map((header) => header.textContent?.trim())).toEqual(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']);
    expect(within(grid).getByRole('columnheader', { name: 'Sunday' })).toBe(headers[0]);
    expect(screen.getByRole('button', { name: 'Previous month' })).toHaveAttribute('data-slot', 'calendar-previous');
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveAttribute('data-slot', 'calendar-next');

    const today = day('Wednesday, October 28, 2026');
    expect(today).toHaveAttribute('aria-current', 'date');
    expect(today).toHaveAttribute('tabindex', '0');
    expect(today).toHaveTextContent('28');
    // 35 days: the weeks of October 2026, with three days of September in the first.
    expect(within(grid).getAllByRole('gridcell')).toHaveLength(35);
    expect(cell('2026-09-29')).toHaveAttribute('data-outside');
  });

  it('shows the full weekday label when a weekdayFormat is given', async () => {
    await render(`<div t0Calendar aria-label="Appointment" weekdayFormat="narrow" [weekStartsOn]="1" ${FIXED}></div>`, {
      imports: [Calendar],
    });
    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent?.trim())).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
  });

  it('selects a day by a click and by Enter, and reports each change', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(`<div t0Calendar aria-label="Appointment" ${FIXED} (valueChange)="change($event)"></div>`, {
      imports: [Calendar],
      componentProperties: { change },
    });
    await user.click(day('Friday, October 16, 2026'));
    expect(change).toHaveBeenLastCalledWith('2026-10-16');
    expect(day('Friday, October 16, 2026')).toHaveAttribute('aria-selected', 'true');
    expect(day('Friday, October 16, 2026')).toHaveFocus();
    // The inner span draws the selected day.
    expect(cell('2026-10-16').querySelector(':scope > span')).toHaveAttribute('data-selected-single', 'true');
    expect(cell('2026-10-15').querySelector(':scope > span')).toHaveAttribute('data-selected-single', 'false');

    await user.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    expect(change).toHaveBeenLastCalledWith('2026-10-24');
    expect(selected()).toEqual(['2026-10-24']);
    // A second press keeps the date: `deselectable` is off.
    await user.keyboard(' ');
    expect(selected()).toEqual(['2026-10-24']);
  });

  it('follows a two-way bound value, and shows its month first', async () => {
    const user = userEvent.setup();
    @Component({
      imports: [Calendar],
      template: `<div t0Calendar aria-label="Appointment" today="2026-10-28" [(value)]="date"></div>`,
    })
    class Host {
      readonly date = signal<CalendarValue>('2026-11-12');
    }
    const { fixture } = await render(Host);
    expect(screen.getByRole('grid', { name: 'November 2026' })).toBeInTheDocument();
    expect(selected()).toEqual(['2026-11-12']);
    await user.click(day('Friday, November 13, 2026'));
    expect(fixture.componentInstance.date()).toBe('2026-11-13');
    fixture.componentInstance.date.set('2026-11-02');
    await fixture.whenStable();
    expect(selected()).toEqual(['2026-11-02']);
  });

  it('turns the month with Previous and Next, and stops at min and max', async () => {
    const user = userEvent.setup();
    const month = vi.fn();
    await render(
      `<div t0Calendar aria-label="Appointment" ${FIXED} min="2026-10-05" max="2026-11-20" (monthChange)="month($event)"></div>`,
      { imports: [Calendar], componentProperties: { month } },
    );
    const previous = screen.getByRole('button', { name: 'Previous month' });
    const next = screen.getByRole('button', { name: 'Next month' });
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    expect(previous).toHaveAttribute('data-disabled');
    expect(previous).toHaveClass('data-disabled:opacity-50');
    await user.click(next);
    expect(month).toHaveBeenLastCalledWith('2026-11');
    expect(screen.getByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(cell('2026-11-21')).toHaveAttribute('aria-disabled', 'true');
    await user.click(previous);
    expect(screen.getByRole('grid', { name: 'October 2026' })).toBeInTheDocument();
    expect(cell('2026-10-04')).toHaveAttribute('data-disabled');
  });

  it.each([
    ['ltr', 'right', 'left'],
    ['rtl', 'left', 'right'],
  ])('brings the weeks of a new month in from the side it is on: %s', async (direction, later, earlier) => {
    const user = userEvent.setup();
    const { container } = await render(`<div style="direction: ${direction}"><div t0Calendar aria-label="Trip" [months]="2" ${FIXED}></div></div>`, {
      imports: [Calendar],
    });
    const sides = () => [...container.querySelectorAll('tbody')].map((weeks) => weeks.getAttribute('data-activation-direction'));
    expect(sides()).toEqual([null, null]);
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(sides()).toEqual([later, later]);
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(sides()).toEqual([earlier, earlier]);
    await vi.waitFor(() => expect(container.querySelector('tbody[data-starting-style]')).toBeNull());
  });

  it('draws Previous and Next in the button variant it is given', async () => {
    await render(`<div t0Calendar aria-label="Appointment" buttonVariant="outline" ${FIXED}></div>`, { imports: [Calendar] });
    for (const name of ['Previous month', 'Next month']) {
      expect(screen.getByRole('button', { name })).toHaveClass('border-border', 'bg-background', 'size-(--cell-size)', 'p-0');
    }
  });

  it('shows month and year selects for the dropdown caption, and each turns the month', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Calendar aria-label="Birthday" captionLayout="dropdown" ${FIXED} min="2024-03-10" max="2027-02-20"></div>`,
      { imports: [Calendar] },
    );
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    const month = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Month' });
    const year = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Year' });
    expect(month).toHaveAttribute('data-slot', 'calendar-month-select');
    expect(year).toHaveAttribute('data-slot', 'calendar-year-select');
    expect([...year.options].map((option) => option.value)).toEqual(['2024', '2025', '2026', '2027']);
    // The select is invisible over a label that shows the chosen option.
    expect(month).toHaveClass('absolute', 'inset-0', 'opacity-0');
    const shown = (select: HTMLSelectElement) => select.nextElementSibling;
    expect(shown(month)).toHaveAttribute('aria-hidden', 'true');
    expect(shown(month)).toHaveTextContent(month.selectedOptions[0]!.text);
    expect(shown(year)).toHaveTextContent('2026');

    await user.selectOptions(month, '12');
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
    expect(shown(month)).toHaveTextContent(month.selectedOptions[0]!.text);
    await user.selectOptions(year, '2025');
    expect(screen.getByRole('grid', { name: 'December 2025' })).toBeInTheDocument();
    expect(shown(year)).toHaveTextContent('2025');
  });

  it('picks a range with two presses and marks its start, middle and end', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(`<div t0Calendar aria-label="Trip" mode="range" ${FIXED} (valueChange)="change($event)"></div>`, {
      imports: [Calendar],
      componentProperties: { change },
    });
    expect(screen.getByRole('grid', { name: 'October 2026' })).toHaveAttribute('aria-multiselectable', 'true');
    await user.click(day('Tuesday, October 13, 2026'));
    await user.click(day('Friday, October 16, 2026'));
    expect(change).toHaveBeenLastCalledWith(['2026-10-13', '2026-10-16']);
    expect(selected()).toEqual(['2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16']);
    const span = (date: string) => cell(date).querySelector(':scope > span')!;
    expect(cell('2026-10-13')).toHaveAttribute('data-range-start');
    expect(span('2026-10-13')).toHaveAttribute('data-range-start', 'true');
    expect(span('2026-10-14')).toHaveAttribute('data-range-middle', 'true');
    expect(span('2026-10-16')).toHaveAttribute('data-range-end', 'true');
    // No day of a range is drawn as a single selected day.
    for (const date of selected()) expect(span(date!)).toHaveAttribute('data-selected-single', 'false');
  });

  it('toggles dates in multiple mode', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(
      `<div t0Calendar aria-label="Holidays" mode="multiple" [defaultValue]="['2026-10-07']" ${FIXED} (valueChange)="change($event)"></div>`,
      { imports: [Calendar], componentProperties: { change } },
    );
    await user.click(day('Friday, October 16, 2026'));
    expect(change).toHaveBeenLastCalledWith(['2026-10-07', '2026-10-16']);
    await user.click(day('Wednesday, October 7, 2026'));
    expect(change).toHaveBeenLastCalledWith(['2026-10-16']);
    expect(cell('2026-10-16').querySelector(':scope > span')).toHaveAttribute('data-selected-single', 'true');
  });

  it('shows two months side by side with one heading, and a visible label over each', async () => {
    const user = userEvent.setup();
    const { container } = await render(`<div t0Calendar aria-label="Trip" [months]="2" ${FIXED}></div>`, { imports: [Calendar] });
    expect(screen.getAllByRole('grid').map((grid) => grid.getAttribute('aria-label'))).toEqual(['October 2026', 'November 2026']);
    const heading = screen.getByRole('heading', { name: 'October – November 2026' });
    expect(heading).toHaveClass('sr-only');
    const labels = [...container.querySelectorAll('caption span[aria-hidden="true"]')].map((label) => label.textContent?.trim());
    expect(labels).toEqual(['October 2026', 'November 2026']);
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getAllByRole('grid').map((grid) => grid.getAttribute('aria-label'))).toEqual(['November 2026', 'December 2026']);
  });

  it('keeps unavailable dates focusable and unselectable, and hides outside days when asked', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Calendar aria-label="Booking" ${FIXED} [unavailable]="['2026-10-14']" [showOutsideDays]="false" fixedWeeks></div>`,
      { imports: [Calendar] },
    );
    const taken = cell('2026-10-14');
    expect(taken).toHaveAttribute('data-unavailable');
    expect(taken).toHaveClass('data-unavailable:line-through');
    await user.click(taken);
    expect(selected()).toEqual([]);
    expect(cell('2026-09-29')).toBeNull();
  });

  it('selects nothing when read-only or disabled, and a disabled calendar has no tab stop', async () => {
    const user = userEvent.setup();
    const { container } = await render(
      `<div t0Calendar aria-label="Payday" defaultValue="2026-10-16" readOnly ${FIXED}></div>
       <div t0Calendar aria-label="Archive" defaultValue="2026-10-16" disabled ${FIXED}></div>`,
      { imports: [Calendar] },
    );
    const [payday, archive] = [...container.querySelectorAll<HTMLElement>('[data-slot="calendar"]')];
    expect(payday).toHaveAttribute('data-readonly');
    expect(archive).toHaveAttribute('data-disabled');
    await user.click(within(payday!).getByRole('gridcell', { name: 'Tuesday, October 20, 2026' }));
    await user.keyboard('{Enter}');
    await user.click(within(archive!).getByRole('gridcell', { name: 'Tuesday, October 20, 2026' }));
    expect(selected()).toEqual(['2026-10-16', '2026-10-16']);
    expect(archive!.querySelector('[data-slot="calendar-day"][tabindex="0"]')).toBeNull();
  });

  it('draws each day from an ng-template inside the calendar, with the day state in reach', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Calendar aria-label="Fares" ${FIXED}>
         <ng-template let-cell>
           <td t0CalendarDay #day="t0CalendarDay" [value]="cell.date" class="fare">
             {{ day.state().label }}<span>{{ day.state().outside ? '' : '$' + cell.date.slice(8) }}</span>
           </td>
         </ng-template>
       </div>`,
      { imports: [Calendar, CalendarDay] },
    );
    const sixteenth = day('Friday, October 16, 2026');
    expect(sixteenth).toHaveAttribute('data-slot', 'calendar-day');
    expect(sixteenth).toHaveClass('fare', 'group/day');
    expect(sixteenth).toHaveTextContent('16$16');
    expect(cell('2026-09-29')).toHaveTextContent(/^\s*29\s*$/);
    await user.click(sixteenth);
    expect(selected()).toEqual(['2026-10-16']);
  });

  it('keeps a user class on the element that draws the calendar', async () => {
    const { container } = await render(`<div t0Calendar aria-label="Appointment" class="rounded-lg border bg-card" ${FIXED}></div>`, {
      imports: [Calendar],
    });
    const root = container.querySelector('[data-slot="calendar"]')!;
    expect(root).toHaveClass('rounded-lg', 'border', 'bg-card', 'w-fit', 'p-2');
    // tailwind-merge drops the background the user class replaces.
    expect(root).not.toHaveClass('bg-background');
    // Angular leaves the class attribute on the host too. `contents!` keeps the host out of the layout,
    // so a border or a display class in it draws nothing a second time.
    expect(root.parentElement).toHaveClass('contents!');
  });

  it('lets an agent find a calendar by name, pick a date and turn the month', async () => {
    const changes: [CalendarValue, string, string | undefined][] = [];
    const before = (change: CalendarValueChange) => changes.push([change.value, change.reason, change.source]);
    await render(
      `<div t0Calendar aria-label="Appointment" defaultValue="2026-10-16" ${FIXED} (beforeValueChange)="before($event)"></div>
       <div t0Calendar aria-label="Trip" mode="range" ${FIXED}></div>`,
      { imports: [Calendar], componentProperties: { before } },
    );
    const entries = agentEntries(agent);
    for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries.map((entry) => [entry.component, entry.label, entry['value'], entry['month'], entry.actions])).toEqual([
      ['calendar', 'Appointment', '2026-10-16', '2026-10', ['setValue', 'setMonth', 'previous', 'next']],
      ['calendar', 'Trip', null, '2026-10', ['setValue', 'setMonth', 'previous', 'next']],
    ]);

    const [appointment, trip] = screen.getAllByRole('grid');
    const picked = await agent.act({ steps: [{ ref: 'Appointment', action: 'setValue', args: ['2026-10-21'] }] });
    expect(picked.ok, picked.error?.message).toBe(true);
    expect(within(appointment!).getByRole('gridcell', { name: 'Wednesday, October 21, 2026' })).toHaveAttribute('aria-selected', 'true');
    expect(changes).toEqual([['2026-10-21', 'imperative', 'agent']]);

    const turned = await agent.act({
      steps: [
        { ref: 'Appointment', action: 'next' },
        { ref: 'Trip', action: 'setValue', args: [['2026-10-13', '2026-10-16']] },
        { ref: 'Trip', action: 'setMonth', args: ['2026-12'] },
        { ref: 'Trip', action: 'previous' },
      ],
    });
    expect(turned.ok, turned.error?.message).toBe(true);
    expect(screen.getAllByRole('grid').map((grid) => grid.getAttribute('aria-label'))).toEqual(['November 2026', 'November 2026']);
    expect(trip).not.toBeUndefined();
    expect(agentEntries(agent).map((entry) => [entry.label, entry['value'], entry['month']])).toEqual([
      ['Appointment', '2026-10-21', '2026-11'],
      ['Trip', ['2026-10-13', '2026-10-16'], '2026-11'],
    ]);
  });

  it('offers an agent no action on a disabled calendar, and refuses a pick on a read-only one', async () => {
    await render(
      `<div t0Calendar aria-label="Archive" defaultValue="2026-10-16" disabled ${FIXED}></div>
       <div t0Calendar aria-label="Payday" defaultValue="2026-10-16" readOnly ${FIXED}></div>`,
      { imports: [Calendar] },
    );
    await agent.act({ steps: [{ ref: 'Payday', action: 'setValue', args: ['2026-10-21'] }] });
    const refused = await agent.act({ steps: [{ ref: 'Archive', action: 'setValue', args: ['2026-10-21'] }] });
    expect(refused.ok).toBe(false);
    expect(selected()).toEqual(['2026-10-16', '2026-10-16']);
  });
});
