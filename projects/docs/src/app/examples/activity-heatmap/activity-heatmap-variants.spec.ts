// The demos of the activity heatmap page, as a reader sees them: the name and the days of each grid,
// the year that a press changes, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ActivityHeatmapDemo } from '../activity-heatmap-demo';
import { ActivityHeatmapColorsDemo } from './colors-demo';
import { ActivityHeatmapLabelsDemo } from './labels-demo';
import { ActivityHeatmapYearDemo } from './year-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, grids: readonly string[]])[] = [
  ['activity-heatmap', ActivityHeatmapDemo, ['Contributions in the last half year: 182 days']],
  ['activity-heatmap-year', ActivityHeatmapYearDemo, ['Commits in 2026: 365 days']],
  ['activity-heatmap-labels', ActivityHeatmapLabelsDemo, ['Runs this spring: 92 days']],
  ['activity-heatmap-colors', ActivityHeatmapColorsDemo, ['Reviews in spring: 91 days', 'Incidents in spring: 91 days']],
];
const shown = (container: Element) =>
  within(container as HTMLElement).getAllByRole('grid').map((grid) => `${grid.getAttribute('aria-label')}: ${grid.querySelectorAll('[role="gridcell"]').length} days`);

describe('activity heatmap demos', () => {
  it.each(DEMOS)('%s draws its days under its name', async (_key, demo, grids) => {
    const { container } = await render(demo);
    expect(shown(container)).toEqual(grids);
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

  it('draws the year that is chosen', async () => {
    const { container } = await render(ActivityHeatmapYearDemo);
    await userEvent.click(screen.getByRole('radio', { name: '2025' }));
    expect(shown(container)).toEqual(['Commits in 2025: 365 days']);
    expect(container.querySelector('[role="gridcell"][tabindex="0"]')!.getAttribute('aria-label')).toContain('Dec 31, 2025');
  });

  it('reads a day in the words of the app', async () => {
    const { container } = await render(ActivityHeatmapLabelsDemo);
    const names = [...container.querySelectorAll('[role="gridcell"]')].map((day) => day.getAttribute('aria-label'));
    expect(names).toContain('Sunday, May 24: 42 km');
    expect(names).toContain('Monday, May 25: rest');
  });
});
