import { Component, LOCALE_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { ActivityHeatmap, type ActivityDay } from './activity-heatmap';

const imports = [ActivityHeatmap];
// 3 May 2026 is a Sunday.
const DATA: Readonly<Record<string, number>> = { '2026-05-05': 1, '2026-05-07': 8, '2026-05-13': 4 };
const heatmap = (attributes = '') => `<div t0ActivityHeatmap label="Commits" [data]="data" ${attributes}></div>`;
const open = (attributes = '', more: Record<string, unknown> = {}) => render(heatmap(attributes), { imports, componentProperties: { data: DATA, ...more } });
const grid = () => screen.getByRole('grid', { name: 'Commits' });
const days = () => screen.getAllByRole('gridcell');
const day = (name: string) => screen.getByRole('gridcell', { name });
const levels = () => Object.fromEntries(days().map((cell) => [cell.getAttribute('aria-label')!.split(' on ')[1]!.replace(', 2026', ''), Number(cell.dataset['level'])]));
const stops = () => days().filter((cell) => cell.tabIndex === 0).map((cell) => cell.getAttribute('aria-label'));
const agent = createAgent();

describe('ActivityHeatmap', () => {
  it('draws a grid with a row per weekday, a column per week and a name for each day', async () => {
    const { container } = await open();
    expect(grid()).toHaveAttribute('aria-readonly', 'true');
    expect(days()).toHaveLength(9);
    expect([...container.querySelectorAll('tbody tr')].map((row) => row.querySelector('th .sr-only')!.textContent)).toEqual([
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ]);
    const tuesday = screen.getByRole('row', { name: /Tuesday/ });
    expect([...tuesday.querySelectorAll('[role="gridcell"]')].map((cell) => cell.getAttribute('aria-label'))).toEqual(['1 on May 5, 2026', '0 on May 12, 2026']);
    // The days before the first and after the last one are empty places.
    expect(container.querySelectorAll('tbody td:not([role])')).toHaveLength(5);
  });

  it('puts each count into a quarter of the highest, and 0 into none', async () => {
    await open();
    expect(levels()).toEqual({ 'May 5': 1, 'May 6': 0, 'May 7': 4, 'May 8': 0, 'May 9': 0, 'May 10': 0, 'May 11': 0, 'May 12': 0, 'May 13': 2 });
  });

  it('takes the highest count of the days it draws, and not of days outside them', async () => {
    await open('from="2026-05-05" to="2026-05-13"', { data: { ...DATA, '2026-04-01': 800, '2026-05-14': 900 } });
    expect(levels()).toMatchObject({ 'May 5': 1, 'May 7': 4, 'May 13': 2 });
  });

  it('takes the count each level starts at', async () => {
    await open('[thresholds]="[2, 4, 8, 16]"');
    expect(levels()).toMatchObject({ 'May 5': 0, 'May 7': 3, 'May 13': 2 });
  });

  it('draws every day from `from` to `to`, also with no data yet', async () => {
    const view = await render(heatmap('from="2026-05-01" to="2026-05-31"'), { imports, componentProperties: { data: {} } });
    expect(days()).toHaveLength(31);
    expect(new Set(Object.values(levels()))).toEqual(new Set([0]));
    await view.rerender({ componentProperties: { data: DATA }, partialUpdate: true });
    expect(days()).toHaveLength(31);
    expect(levels()).toMatchObject({ 'May 7': 4 });
  });

  it('draws no day for no data, a wrong date or an end before the start', async () => {
    await render(
      `<div t0ActivityHeatmap label="None" [data]="{}"></div>
       <div t0ActivityHeatmap label="Wrong" [data]="{ '5 May': 1 }"></div>
       <div t0ActivityHeatmap label="Back" [data]="{}" from="2026-05-02" to="2026-05-01"></div>`,
      { imports },
    );
    expect(screen.getAllByRole('grid')).toHaveLength(3);
    expect(screen.queryAllByRole('gridcell')).toEqual([]);
  });

  it('names the months above their weeks, but not one with a single week beside another', async () => {
    const { container } = await render(
      `<div t0ActivityHeatmap label="Long" [data]="{}" from="2026-01-30" to="2026-03-31"></div><div t0ActivityHeatmap label="Day" [data]="{}" from="2026-05-04" to="2026-05-04"></div>`,
      { imports },
    );
    const names = [...container.querySelectorAll('thead')].map((head) => [...head.querySelectorAll('td[colspan]')].map((cell) => `${cell.textContent} ${cell.getAttribute('colspan')}`));
    expect(names).toEqual([[' 1', 'Feb 4', 'Mar 5'], ['May 1']]);
  });

  it('writes the dates in the language of the app and starts its week', async () => {
    const { container } = await render(`${heatmap()}<div t0ActivityHeatmap label="Own" locale="en-GB" [weekStartsOn]="6" [data]="data"></div>`, {
      imports,
      componentProperties: { data: DATA },
      providers: [{ provide: LOCALE_ID, useValue: 'de-DE' }],
    });
    const first = [...container.querySelectorAll('tbody')].map((body) => body.querySelector('th .sr-only')!.textContent);
    expect(first).toEqual(['Montag', 'Saturday']);
    expect(day('4 on 13 May 2026')).toBeVisible();
    expect(day('4 on 13. Mai 2026')).toBeVisible();
  });

  it('takes the text of a day from the app', async () => {
    const getDayLabel = ({ date, count, level }: ActivityDay) => `${date}: ${count} km, level ${level}`;
    await open('[getDayLabel]="getDayLabel"', { getDayLabel });
    expect(day('2026-05-07: 8 km, level 4')).toBeVisible();
  });

  it('draws the legend with the words of the app, or none', async () => {
    const { container } = await render(`${heatmap(`[legend]="['Rest', 'Long run']"`)}${heatmap('[legend]="false"')}`, { imports, componentProperties: { data: DATA } });
    const legends = container.querySelectorAll('[data-slot="activity-heatmap-legend"]');
    expect(legends).toHaveLength(1);
    expect([legends[0]!.firstElementChild!.textContent, legends[0]!.lastElementChild!.textContent]).toEqual(['Rest', 'Long run']);
    expect(legends[0]).toHaveAttribute('aria-hidden', 'true');
    expect([...legends[0]!.querySelectorAll('[data-level]')].map((swatch) => swatch.getAttribute('data-level'))).toEqual(['0', '1', '2', '3', '4']);
  });

  it('is one tab stop on the last day, and shows the tooltip of the day with focus', async () => {
    const user = userEvent.setup();
    await open();
    expect(stops()).toEqual(['4 on May 13, 2026']);
    await user.tab();
    expect(day('4 on May 13, 2026')).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('4 on May 13, 2026');
    await user.keyboard('{ArrowLeft}');
    expect(day('0 on May 6, 2026')).toHaveFocus();
    expect(stops()).toEqual(['0 on May 6, 2026']);
    await vi.waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('0 on May 6, 2026'));
    // The week before has no Wednesday, so the key does nothing.
    await user.keyboard('{ArrowLeft}');
    expect(day('0 on May 6, 2026')).toHaveFocus();
  });

  it('shows the new count in the tooltip that is open', async () => {
    const user = userEvent.setup();
    const view = await open();
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('4 on May 13, 2026');
    await view.rerender({ componentProperties: { data: { ...DATA, '2026-05-13': 5 } }, partialUpdate: true });
    expect(screen.getByRole('tooltip')).toHaveTextContent('5 on May 13, 2026');
  });

  it('keeps the own name of every day when the tooltip has been on another one, and says it once', async () => {
    const user = userEvent.setup();
    const view = await open();
    await user.tab();
    await screen.findByRole('tooltip');
    await user.keyboard('{ArrowLeft}');
    await vi.waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('0 on May 6, 2026'));
    await view.rerender({ componentProperties: { data: { ...DATA, '2026-05-20': 1 } }, partialUpdate: true });
    for (const cell of days()) {
      expect(cell).toHaveAccessibleName(cell.getAttribute('aria-label')!);
      expect(cell).not.toHaveAccessibleDescription();
    }
  });

  it('moves the other way from right to left', async () => {
    const user = userEvent.setup();
    document.documentElement.dir = 'rtl';
    try {
      await render(`<div dir="rtl" style="direction: rtl">${heatmap()}</div>`, { imports, componentProperties: { data: DATA } });
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(day('0 on May 6, 2026')).toHaveFocus();
    } finally {
      document.documentElement.removeAttribute('dir');
    }
  });

  it('keeps the active day when a count changes, and goes to the last day of other dates', async () => {
    const user = userEvent.setup();
    const view = await open();
    await user.tab();
    await user.keyboard('{ArrowUp}');
    expect(stops()).toEqual(['0 on May 12, 2026']);
    await view.rerender({ componentProperties: { data: { ...DATA, '2026-05-12': 3 } }, partialUpdate: true });
    expect(stops()).toEqual(['3 on May 12, 2026']);
    await view.rerender({ componentProperties: { data: { '2026-06-01': 1, '2026-06-20': 2 } }, partialUpdate: true });
    expect(stops()).toEqual(['2 on Jun 20, 2026']);
  });

  it('keeps the tab stop and the focus on a day when days come before and after it, and starts at the last day until then', async () => {
    const user = userEvent.setup();
    const view = await open();
    const extend = (data: Record<string, number>) => view.rerender({ componentProperties: { data }, partialUpdate: true });
    await extend({ ...DATA, '2026-05-14': 2 });
    expect(stops()).toEqual(['2 on May 14, 2026']);
    await user.tab();
    await extend({ ...DATA, '2026-05-14': 2, '2026-05-29': 1 });
    expect(stops()).toEqual(['2 on May 14, 2026']);
    expect(day('2 on May 14, 2026')).toHaveFocus();
    await extend({ '2026-04-01': 3, ...DATA, '2026-05-14': 2, '2026-05-29': 1 });
    expect(stops()).toEqual(['2 on May 14, 2026']);
    expect(day('2 on May 14, 2026')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(day('0 on May 21, 2026')).toHaveFocus();
  });

  it('takes focusDay from the app and from an agent, and refuses a day it does not have', async () => {
    @Component({ imports, template: `<div t0ActivityHeatmap #map="t0ActivityHeatmap" label="Commits" [data]="data()"></div><button (click)="map.focusDay('2026-05-07')">Best day</button>` })
    class Host {
      readonly data = signal(DATA);
    }
    await render(Host);
    await userEvent.click(screen.getByRole('button', { name: 'Best day' }));
    expect(day('8 on May 7, 2026')).toHaveFocus();

    const entry = agent.snapshot().find(({ component }) => component === 'activity-heatmap')!;
    expect(entry).toMatchObject({ label: 'Commits', actions: ['focusDay'] });
    expect(await agent.act({ steps: [{ ref: entry.ref, action: 'focusDay', args: ['2026-05-09'] }] })).toMatchObject({ ok: true });
    expect(day('0 on May 9, 2026')).toHaveFocus();
    const refused = await agent.act({ steps: [{ ref: entry.ref, action: 'focusDay', args: ['2026-05-30'] }] });
    expect(refused).toMatchObject({ ok: false, error: { message: expect.stringContaining('The days go from 2026-05-05 to 2026-05-13') } });
  });
});
