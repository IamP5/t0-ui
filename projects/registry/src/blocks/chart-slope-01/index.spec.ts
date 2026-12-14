// The chart-slope-01 block: a line and two labels for each channel, the labels kept apart, and the
// table a screen reader gets.
// Not covered: how the lines draw and the painted layout, which verification/motion/chart-blocks.test.ts reads.
import { render, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { spread } from './components/chart-slope';
import { ChartSlope01 } from './index';

const bridge = probeBridge();

const labels = (container: Element, side: string) => [...container.querySelectorAll<HTMLElement>(`[data-side="${side}"]`)];

describe('ChartSlope01', () => {
  it('draws a line for each channel between the places of its two labels', async () => {
    const { container } = await render(ChartSlope01);
    const lines = [...container.querySelectorAll('line.motion-draw')];
    expect(lines).toHaveLength(5);
    expect(labels(container, 'start').map((label) => [...label.children].map((part) => part.textContent).join(' '))).toEqual([
      'Referral 6.1%',
      'Email 3.8%',
      'Search 5.2%',
      'Social 2.9%',
      'Ads 3.2%',
    ]);
    expect(labels(container, 'end').map((label) => label.textContent!.trim())).toEqual(['6.7%', '7.4%', '4.9%', '3.3%', '2.1%']);
    // The line in focus is drawn last, so it is on top where two cross.
    expect(lines.map((line) => line.parentElement!.hasAttribute('data-focus'))).toEqual([false, false, false, false, true]);
    // A higher rate is a smaller y, and email goes up the most.
    const [start, end] = ['y1', 'y2'].map((name) => lines.map((line) => parseFloat(line.getAttribute(name)!)));
    expect(start.indexOf(Math.min(...start))).toBe(0);
    expect(end.indexOf(Math.min(...end))).toBe(4);
  });

  it.each(['start', 'end'])('keeps the %s labels a line apart', async (side) => {
    const { container } = await render(ChartSlope01);
    const tops = labels(container, side).map((label) => parseFloat(label.style.top)).sort((a, b) => a - b);
    for (const [at, top] of tops.entries()) if (at) expect(top - tops[at - 1]!).toBeGreaterThanOrEqual(1.249);
  });

  it('keeps a cluster of labels at the top or the bottom inside the plot', () => {
    for (const places of [[1.25, ...Array.from({ length: 7 }, () => 16.75)], [1.25, 1.3, 1.4, 1.4, 1.5, 16.75], [1.25]]) {
      const tops = spread(places).sort((a, b) => a - b);
      expect(tops[0]).toBeGreaterThanOrEqual(0.625);
      expect(tops.at(-1)).toBeLessThanOrEqual(18 - 0.625);
      for (const [at, top] of tops.entries()) if (at) expect(top - tops[at - 1]!).toBeGreaterThanOrEqual(1.249);
    }
  });

  it('says every number in a named table, and hides the drawing from a screen reader', async () => {
    const { container } = await render(ChartSlope01);
    const table = within(container as HTMLElement).getByRole('table', { name: 'Sign-up rate by channel' });
    expect(within(table).getAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent!.trim()))).toEqual([
      ['Channel', 'Q1', 'Q2'],
      ['Referral', '6.1%', '6.7%'],
      ['Email', '3.8%', '7.4%'],
      ['Search', '5.2%', '4.9%'],
      ['Social', '2.9%', '3.3%'],
      ['Ads', '3.2%', '2.1%'],
    ]);
    expect(container.querySelector('svg')!.closest('[aria-hidden="true"]')).toBeTruthy();
  });

  it('is agent-ready, with nothing hidden before it knows where it is', async () => {
    const { container, fixture } = await render(ChartSlope01);
    await fixture.whenStable();
    expect(container.querySelector('[data-reveal="pending"]')).toBeNull();
    expect((await checkAgentReady(bridge, fixture, 'chart-slope-01')).failures).toEqual([]);
  });
});
