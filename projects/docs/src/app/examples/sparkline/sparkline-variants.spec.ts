// The demos of the sparkline page, as a reader sees them: which sparklines a screen reader reads, and
// that each one draws its data.
import '../../../testing/jsdom';
import { render, within } from '@testing-library/angular';
import { SparklineDemo } from '../sparkline-demo';
import { SparklineLab } from '../sparkline-lab';
import { SparklineColorDemo } from './color-demo';
import { SparklineTableDemo } from './table-demo';
import { SparklineVariantsDemo } from './variants-demo';

const names = (container: Element) => within(container as HTMLElement).queryAllByRole('img').map((image) => image.getAttribute('aria-label'));
const drawn = (container: Element) => [...container.querySelectorAll('[t0Sparkline]')].map((sparkline) => [...sparkline.querySelectorAll('path')].every((path) => path.getAttribute('d')));

describe('sparkline demos', () => {
  it.each([
    ['sparkline', SparklineDemo, ['Revenue in the last 12 weeks, going up'], 1],
    ['sparkline-variants', SparklineVariantsDemo, ['Visits as a line', 'Visits as an area', 'Visits as bars'], 3],
    ['sparkline-color', SparklineColorDemo, [], 3],
    ['sparkline-table', SparklineTableDemo, [], 3],
  ] as const)('%s draws its data, and names only what the text does not say', async (_key, demo, expected, count) => {
    const { container } = await render<unknown>(demo);
    expect(names(container)).toEqual(expected);
    expect(drawn(container)).toEqual(Array.from({ length: count }, () => true));
  });

  it('draws the rows of the table on one scale', async () => {
    const { container } = await render(SparklineTableDemo);
    const tops = [...container.querySelectorAll('path')].map((path) => Math.min(...[...path.getAttribute('d')!.matchAll(/M[^,]+,([\d.]+)/g)].map(([, top]) => Number(top))));
    expect(tops).toEqual([0, 47.5, 35]);
  });

  it('draws no path data that is not a number, for any series of the lab', async () => {
    const { container } = await render(SparklineLab);
    for (const path of container.querySelectorAll('path')) expect(path.getAttribute('d')).not.toMatch(/NaN|Infinity/);
  });
});
