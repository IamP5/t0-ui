import { Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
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
  describe('interactive', () => {
    const scrub = () => screen.getByRole('slider', { name: 'Visits' });
    const host = (attributes = '') =>
      render(
        `<span t0Sparkline interactive label="Visits" [data]="data" [labels]="days" [format]="{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }" locale="en-US" [(activeIndex)]="index" (activeIndexChange)="changes.push($event)" ${attributes}></span>`,
        { imports, componentProperties: { data: [2, 6, 4, 9, 1], days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], index: undefined as number | null | undefined, changes: [] as (number | null)[] } },
      );
    /** A box 100px wide from x 0, for the pointer. */
    const sized = (element: Element) =>
      Object.assign(element, { getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20, x: 0, y: 0 }) as DOMRect });

    it('is a slider in the tab order that reads the latest point, with its label and its value formatted', async () => {
      await host();
      expect(scrub()).toHaveAttribute('tabindex', '0');
      expect(scrub()).toHaveAttribute('aria-valuemin', '1');
      expect(scrub()).toHaveAttribute('aria-valuemax', '5');
      expect(scrub()).toHaveAttribute('aria-valuenow', '5');
      expect(scrub()).toHaveAttribute('aria-valuetext', 'Fri: $1');
      expect(scrub()).not.toHaveAttribute('aria-hidden');
      expect(scrub()).not.toHaveAttribute('data-scrubbing');
      expect(scrub().style.touchAction).toBe('pan-y pinch-zoom');
    });

    it('steps through the points with the arrow keys, Page Up and Down, Home and End, and Escape lets go', async () => {
      const user = userEvent.setup();
      const { fixture } = await host();
      const changes = fixture.componentInstance.changes as (number | null)[];
      scrub().focus();
      await user.keyboard('{ArrowLeft}');
      expect(scrub()).toHaveAttribute('data-scrubbing');
      expect(scrub()).toHaveAttribute('aria-valuetext', 'Thu: $9');
      await user.keyboard('{ArrowDown}{ArrowRight}{ArrowUp}{ArrowUp}{Home}{PageUp}{End}{PageDown}{Escape}');
      expect(changes).toEqual([3, 2, 3, 4, 0, 1, 4, 3, null]);
      expect(scrub()).not.toHaveAttribute('data-scrubbing');
      expect(scrub()).toHaveAttribute('aria-valuenow', '5');
    });

    it('ends a scrub when focus leaves', async () => {
      const user = userEvent.setup();
      const { fixture } = await host();
      const next = document.body.appendChild(Object.assign(document.createElement('button'), { textContent: 'Next' }));
      onTestFinished(() => next.remove());
      scrub().focus();
      await user.keyboard('{Home}');
      await user.tab();
      expect(fixture.componentInstance.changes).toEqual([0, null]);
    });

    it('follows a mouse over it and lets go when it leaves, and tells the app the value there', async () => {
      const { fixture } = await host('#spark="t0Sparkline"');
      sized(scrub());
      fireEvent.pointerMove(scrub(), { pointerType: 'mouse', clientX: 26, clientY: 10 });
      fixture.detectChanges();
      expect(fixture.componentInstance.changes).toEqual([1]);
      expect(scrub()).toHaveAttribute('aria-valuetext', 'Tue: $6');
      fireEvent.pointerLeave(scrub(), { pointerType: 'mouse' });
      expect(fixture.componentInstance.changes).toEqual([1, null]);
    });

    it('holds a finger from where it goes down until it lifts, even off the line', async () => {
      const { fixture } = await host();
      sized(scrub());
      const capture = vi.fn();
      Object.assign(scrub(), { setPointerCapture: capture, hasPointerCapture: () => true, releasePointerCapture: vi.fn() });
      fireEvent.pointerDown(scrub(), { pointerType: 'touch', pointerId: 3, clientX: 51, clientY: 10, button: 0 });
      expect(capture).toHaveBeenCalledWith(3);
      fireEvent.pointerMove(scrub(), { pointerType: 'touch', pointerId: 3, clientX: 400, clientY: 90 });
      fireEvent.pointerUp(scrub(), { pointerType: 'touch', pointerId: 3 });
      expect(fixture.componentInstance.changes).toEqual([2, 4, null]);
    });

    it('puts the cursor where the app says, and gives the value at it', async () => {
      @Component({
        imports,
        template: `<span t0Sparkline interactive label="Visits" [data]="[2, 6, 4]" [activeIndex]="index()" #spark="t0Sparkline"></span><output>{{ spark.activeValue() }}</output>`,
      })
      class Host {
        readonly index = signal<number | null>(1);
      }
      const { fixture } = await render(Host);
      expect(scrub()).toHaveAttribute('data-scrubbing');
      expect(scrub()).toHaveAttribute('aria-valuetext', 'Point 2: 6');
      expect(screen.getByRole('status')).toHaveTextContent('6');
      fixture.componentInstance.index.set(null);
      fixture.detectChanges();
      expect(scrub()).not.toHaveAttribute('data-scrubbing');
      expect(screen.getByRole('status')).toHaveTextContent('4');
    });

    it('gives the value to a headline that comes before it', async () => {
      @Component({
        imports,
        template: `<output>{{ spark.activeValue() }}</output><span t0Sparkline interactive label="Visits" [data]="[2, 6, 4]" #spark="t0Sparkline"></span>`,
      })
      class Host {}
      await render(Host);
      expect(screen.getByRole('status')).toHaveTextContent('4');
    });

    it('lets an agent move the cursor, and only on an interactive sparkline', async () => {
      const agent = createAgent();
      const { fixture } = await host();
      const result = await agent.act({ steps: [{ ref: 'Visits', action: 'setValue', args: [2] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(fixture.componentInstance.changes).toEqual([2]);
    });

    it('draws no cursor without the input, and the same picture as before', async () => {
      await draw([1, 2], 'label="Going up"');
      const sparkline = screen.getByTestId('sparkline');
      expect(sparkline).toHaveAttribute('role', 'img');
      expect(sparkline).not.toHaveAttribute('tabindex');
      expect(sparkline.querySelector('[data-slot="sparkline-cursor"]')).toBeNull();
      expect(sparkline.querySelectorAll('svg')).toHaveLength(1);
    });

    // The motion test watches the frames. Here: the glide of the cursor is a length of the motion level, so it is 0 without motion.
    it('moves the cursor at once without motion', async () => {
      const user = userEvent.setup();
      await render(`<div style="--motion-movement: 0"><span t0Sparkline interactive label="Visits" [data]="[2, 6, 4]"></span></div>`, { imports });
      scrub().focus();
      await user.keyboard('{Home}');
      const cursor = scrub().querySelector<HTMLElement>('[data-slot="sparkline-cursor"]')!;
      expect(cursor.className).toContain('[transition-duration:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement)),');
      expect(scrub()).toHaveAttribute('aria-valuenow', '1');
    });
  });
});
