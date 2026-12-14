// The demos of the gauge page, as a reader sees them: each gauge with its name, its value, its shape
// and its level, the count in the middle, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { GaugeDemo } from '../gauge-demo';
import { GaugeCountDemo } from './count-demo';
import { GaugeLevelsDemo } from './levels-demo';
import { GaugeShapesDemo } from './shapes-demo';
import { GaugeSizesDemo } from './sizes-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, gauges: readonly string[]])[] = [
  ['gauge', GaugeDemo, ['CPU load 64% arc default good', 'Memory 82% arc default warning', 'Disk 96% arc default critical']],
  ['gauge-shapes', GaugeShapesDemo, ['Arc 72% arc default good', 'Half 72% half default good', 'Ring 72% ring default good']],
  ['gauge-sizes', GaugeSizesDemo, ['Small 45% arc sm good', 'Default 45% arc default good', 'Large 45% arc lg good']],
  ['gauge-levels', GaugeLevelsDemo, ['Frankfurt 86 ms arc default good', 'São Paulo 212 ms arc default warning', 'Sydney 340 ms arc default critical']],
  ['gauge-count', GaugeCountDemo, ['Page speed score 78 arc lg good']],
];
const shown = (container: Element) =>
  within(container as HTMLElement).getAllByRole('meter').map((gauge) => {
    const label = gauge.getAttribute('aria-label') ?? document.getElementById(gauge.getAttribute('aria-labelledby')!)!.textContent;
    const { shape, size, level } = gauge.dataset;
    return `${label} ${gauge.getAttribute('aria-valuetext')} ${shape} ${size} ${level}`;
  });

describe('gauge demos', () => {
  it.each(DEMOS)('%s draws its gauges with their names, values, shapes and levels', async (_key, demo, gauges) => {
    const { container } = await render(demo);
    expect(shown(container)).toEqual(gauges);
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

  it('counts to the new score beside the line', async () => {
    const user = userEvent.setup();
    const { container } = await render(GaugeCountDemo);
    await user.click(screen.getByRole('button', { name: 'Measure again' }));
    expect(shown(container)).toEqual(['Page speed score 92 arc lg good']);
    expect(container.querySelector('[t0CountUp] .sr-only')!.textContent).toBe('92');
    expect(container.querySelector('[t0GaugeValue]')!.getAttribute('aria-hidden')).toBe('true');
  });
});
