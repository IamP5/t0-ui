import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Sparkline } from './sparkline';

const imports = [Sparkline];
const draw = async (data: readonly number[], attributes = '') =>
  render(`<span t0Sparkline data-testid="sparkline" [data]="data" ${attributes}></span>`, { imports, componentProperties: { data } });
const paths = () => [...screen.getByTestId('sparkline').querySelectorAll('path')].map((path) => path.getAttribute('d')!);
/** The points a line goes through: where it starts, and the end of each curve. */
const points = (path: string) =>
  [...path.matchAll(/[MC]([^MCLZ]+)/g)].map(([, numbers]) =>
    numbers!
      .trim()
      .split(' ')
      .at(-1)!
      .split(',')
      .map(Number),
  );
/** Every y of a curve, its control points too. A curve stays inside the box of its control points. */
const heights = (path: string) => [...path.matchAll(/,(-?[\d.]+)/g)].map(([, y]) => Number(y));
/** Each bar as x, top, width and bottom. */
const bars = (path: string) => [...path.matchAll(/M([\d.]+),([\d.]+)h([\d.]+)V([\d.]+)/g)].map((bar) => bar.slice(1).map(Number));

describe('Sparkline', () => {
  it('draws a line through every value, from the lowest at the bottom to the highest at the top', async () => {
    await draw([2, 4, 3, 10]);
    expect(points(paths()[0]!)).toEqual([
      [0, 100],
      [33.33, 75],
      [66.67, 87.5],
      [100, 0],
    ]);
  });

  it('never passes a high or a low of the data between two values', async () => {
    await draw([0, 10, 9, 10, 0, 0, 1]);
    const [path] = paths();
    expect([Math.min(...heights(path!)), Math.max(...heights(path!))]).toEqual([0, 100]);
    // The two equal values in a row are joined by a level line.
    expect(path).toMatch(/66\.67,100C72\.22,100 77\.78,/);
  });

  it('closes the area at the bottom', async () => {
    await draw([1, 3], 'variant="area"');
    const [area, line] = paths();
    expect(area).toBe(`${line}L100,100L0,100Z`);
  });

  it('draws a bar for each value from zero, and a negative one below it', async () => {
    await draw([4, -4, 2, 0], 'variant="bars"');
    expect(bars(paths()[0]!)).toEqual([
      [0, 0, 15.79, 50],
      [21.05, 50, 15.79, 100],
      [42.11, 25, 15.79, 50],
      [63.16, 50, 15.79, 50],
    ]);
  });

  it('fills the box with five bars or more, and draws one value as a bar and not as a slab', async () => {
    const { rerender } = await draw([1, 2, 3, 4, 5], 'variant="bars"');
    const [x, , width] = bars(paths()[0]!).at(-1)!;
    expect(x! + width!).toBeCloseTo(100, 1);
    await rerender({ componentProperties: { data: [5] } });
    expect(bars(paths()[0]!)).toEqual([[0, 0, 15.79, 100]]);
  });

  it('draws on the scale of min and max, and a value outside of it at the edge', async () => {
    await draw([5, 10, 40], '[min]="0" [max]="20"');
    expect(points(paths()[0]!).map(([, y]) => y)).toEqual([75, 50, 0]);
  });

  it.each([
    ['at min', [5, 5], '[min]="5"', 100],
    ['at and below min', [3, 5], '[min]="5"', 100],
    ['at max', [0, 0], '[max]="0"', 0],
    ['at and above max', [8, 5], '[max]="5"', 0],
    ['equal, with both bounds around it', [5, 5], '[min]="0" [max]="10"', 50],
    ['equal, with a bound that is null', [5, 5], '[min]="null" [max]="null"', 50],
  ])('draws a series %s at that edge', async (_name, data, bounds, edge) => {
    await draw(data, bounds);
    expect(points(paths()[0]!).map(([, y]) => y)).toEqual([edge, edge]);
  });

  it('leaves out a value that is not a finite number and keeps its place', async () => {
    await draw([1, NaN, 3]);
    expect(points(paths()[0]!)).toEqual([
      [0, 100],
      [100, 0],
    ]);
  });

  it.each([
    ['one value', [7], [[0, 50], [100, 50]]],
    ['equal values', [5, 5], [[0, 50], [100, 50]]],
    ['no value', [], []],
    ['only values that are not numbers', [NaN, Infinity], []],
  ])('draws %s without an error', async (_name, data, expected) => {
    await draw(data, 'variant="area"');
    expect(points(paths()[1]!)).toEqual(expected);
    expect(paths().join()).not.toMatch(/NaN|Infinity/);
  });

  it('draws new data', async () => {
    const { rerender } = await draw([1, 2]);
    await rerender({ componentProperties: { data: [2, 1] } });
    expect(points(paths()[0]!)).toEqual([
      [0, 0],
      [100, 100],
    ]);
  });

  it('is hidden from a screen reader until it has a label', async () => {
    await render('<span t0Sparkline [data]="[1, 2]" [label]="label"></span>', { imports, componentProperties: { label: undefined } as { label?: string } });
    expect(screen.queryByRole('img')).toBeNull();
    expect(document.querySelector('[t0Sparkline]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('reads as one image with its label', async () => {
    const { getAllByRole } = await render('<span t0Sparkline [data]="[1, 2]" label="Going up"></span>', { imports });
    const image = screen.getByRole('img', { name: 'Going up' });
    expect(image).not.toHaveAttribute('aria-hidden');
    expect(getAllByRole('img')).toEqual([image]);
  });

  it('gives an agent nothing to act on', async () => {
    const agent = createAgent();
    const before = agent.snapshot().filter((entry) => !entry.offPage).length;
    await draw([1, 2], 'label="Going up"');
    expect(agent.snapshot().filter((entry) => !entry.offPage)).toHaveLength(before);
  });
});
