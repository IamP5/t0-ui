import '../../../../testing/jsdom';
import type { ChartContext } from '@/components/ui/chart/chart';
import { chartRadar, svg, type RadarOptions } from './radar';

interface Row {
  month: string;
  desktop: number;
  mobile: number;
}

const data: Row[] = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 305, mobile: 200 },
  { month: 'March', desktop: 237, mobile: 120 },
  { month: 'April', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'June', desktop: 214, mobile: 140 },
];

function draw(options: Partial<RadarOptions<Row>> = {}, size = 250) {
  const element = document.createElement('div');
  Object.defineProperty(element, 'clientWidth', { value: size });
  Object.defineProperty(element, 'clientHeight', { value: size });
  element.getBoundingClientRect = () => new DOMRect(0, 0, size, size);
  document.body.append(element);
  const shown: Row[] = [];
  const context: ChartContext = {
    config: {},
    tooltipContent: (inputs) => {
      shown.push(inputs.payload?.[0]?.payload as Row);
      return document.createElement('div');
    },
  };
  const chart = chartRadar<Row>({
    data,
    nameKey: 'month',
    series: [{ key: 'desktop', fillOpacity: 0.6 }, { key: 'mobile' }],
    tooltip: (row) => ({ payload: [{ payload: row }] }),
    ...options,
  })(element, context);
  const numbers = (text: string | null | undefined) => (text ?? '').split(/[ ,]/).map((part) => Math.round(Number(part) * 100) / 100);
  return { element, chart, shown, numbers, all: (selector: string) => [...element.querySelectorAll<SVGElement>(selector)] };
}

const move = (element: HTMLElement, x: number, y: number) =>
  element.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }));

// The numbers are those of Recharts for the same data in a box of 250px, read from ui.shadcn.com.
describe('chartRadar', () => {
  it('draws a ring at each tick of the scale and a line to each corner, 80% of the way to the margin', () => {
    const { all, numbers } = draw({ grid: {} });
    const rings = all('polygon[stroke="var(--border)"]');
    expect(rings).toHaveLength(4);
    expect(numbers(rings.at(-1)?.getAttribute('points'))).toEqual([125, 29, 208.14, 77, 208.14, 173, 125, 221, 41.86, 173, 41.86, 77]);
    expect(all('line')).toHaveLength(6);
  });

  it('draws circles, no lines, rings of a given radius, or no grid', () => {
    expect(draw({ grid: { type: 'circle', radialLines: false } }).all('circle').map((ring) => ring.getAttribute('r'))).toEqual(['24', '48', '72', '96']);
    expect(draw({ grid: { type: 'circle', radialLines: false } }).all('line')).toHaveLength(0);
    expect(draw({ grid: { radii: [90], class: 'fill-red-500' } }).all('polygon.fill-red-500')).toHaveLength(1);
    expect(draw({ grid: false }).all('[stroke="var(--border)"]')).toHaveLength(0);
  });

  it('fits the chart to what the margin leaves and keeps it in the center of the box', () => {
    const { all, numbers } = draw({ margin: { top: 10, right: 10, bottom: 10, left: 10 } });
    expect(numbers(all('polygon[stroke="var(--border)"]').at(-1)?.getAttribute('points')).slice(0, 2)).toEqual([125, 33]);
    const legend = draw({ margin: { top: -40, bottom: 50 } });
    expect(legend.numbers(legend.all('polygon[stroke="var(--border)"]').at(-1)?.getAttribute('points')).slice(0, 2)).toEqual([125, 29]);
  });

  it('draws each series on the scale of the ticks, in its color, with its opacity, outline and dots', () => {
    const { all, numbers } = draw({ series: [{ key: 'desktop', fillOpacity: 0.6, dot: 4 }, { key: 'mobile', fillOpacity: 0, strokeWidth: 2 }] });
    const [desktop] = all('polygon[fill="var(--color-desktop)"]');
    expect(desktop.getAttribute('fill-opacity')).toBe('0.6');
    expect(desktop.hasAttribute('stroke')).toBe(false);
    expect(numbers(desktop.getAttribute('points'))).toEqual([125, 69.2, 204.24, 79.25, 186.57, 160.55, 125, 146.9, 70.7, 156.35, 69.4, 92.9]);
    const [mobile] = all('polygon[fill="var(--color-mobile)"]');
    expect([mobile.getAttribute('stroke'), mobile.getAttribute('stroke-width')]).toEqual(['var(--color-mobile)', '2']);
    expect(all('circle[fill="var(--color-desktop)"]').map((dot) => dot.getAttribute('r'))).toEqual(Array(6).fill('4'));
    expect(all('circle[fill="var(--color-mobile)"]')).toHaveLength(0);
  });

  it('labels each corner 8px outside the grid, anchored on the side it is on', () => {
    const { all } = draw();
    const labels = all('text');
    expect(labels.map((label) => label.textContent)).toEqual(data.map((row) => row.month));
    expect(labels.map((label) => label.getAttribute('text-anchor'))).toEqual(['middle', 'start', 'start', 'middle', 'end', 'end']);
    expect(labels.map((label) => label.getAttribute('dy'))).toEqual(['0em', '0.355em', '0.355em', '0.71em', '0.355em', '0.355em']);
    expect([labels[0].getAttribute('x'), labels[0].getAttribute('y')]).toEqual(['125', '21']);
    expect(Number(labels[1].getAttribute('x'))).toBeCloseTo(215.07, 2);
  });

  it('draws a custom label where the name would be, and no label without a name key', () => {
    const { all } = draw({ tick: ({ x, y, textAnchor, index, row }) => svg('text', { x, y, 'text-anchor': textAnchor, 'data-index': index }, [svg('tspan', {}, [`${row.desktop}`])]) });
    expect(all('text').map((label) => label.textContent)).toEqual(data.map((row) => `${row.desktop}`));
    expect(all('text[data-index="4"]')[0].getAttribute('text-anchor')).toBe('end');
    expect(draw({ nameKey: undefined }).all('text')).toHaveLength(0);
  });

  it('writes the ticks of the scale along the angle of a radius axis', () => {
    const { all } = draw({ nameKey: undefined, radiusAxis: { angle: 60, color: 'var(--foreground)' } });
    const ticks = all('text');
    expect(ticks.map((tick) => tick.textContent)).toEqual(['0', '80', '160', '240', '320']);
    expect(Number(ticks[4].getAttribute('x'))).toBeCloseTo(173, 5);
    expect(Number(ticks[4].getAttribute('y'))).toBeCloseTo(41.86, 2);
    expect(ticks[1].getAttribute('transform')).toMatch(/^rotate\(30, 137, 104\.2/);
  });

  it('shows the tooltip of the row whose corner is nearest in angle while the pointer is inside the grid', () => {
    const { element, shown, all } = draw();
    move(element, 150, 90);
    expect(shown.at(-1)?.month).toBe('February');
    expect(all('g > circle')).toHaveLength(2);
    move(element, 152, 92);
    expect(shown).toHaveLength(1);
    move(element, 60, 160);
    expect(shown.at(-1)?.month).toBe('May');
    move(element, 120, 60);
    expect(shown.at(-1)?.month).toBe('January');
    move(element, 10, 10);
    expect(all('g > circle')).toHaveLength(0);
    element.dispatchEvent(new MouseEvent('pointerleave'));
    expect(shown).toHaveLength(3);
  });

  it('removes its drawing and its tooltip when destroyed', () => {
    const { element, chart } = draw();
    chart.destroy();
    expect(element.childElementCount).toBe(0);
  });
});
