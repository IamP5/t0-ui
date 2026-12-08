// The demos of the shimmer page: each one draws its text with `shimmer` and the setting its section is about.
// The sweep is CSS, so jsdom checks the classes and Chromium (verification/layout/component-preview.test.ts) checks the frame.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ShimmerAngleDemo } from './angle-demo';
import { ShimmerColorDemo } from './color-demo';
import { ShimmerDurationDemo } from './duration-demo';
import { ShimmerMarkerDemo } from './marker-demo';
import { ShimmerNoneDemo } from './none-demo';
import { ShimmerRtlDemo } from './rtl-demo';
import { ShimmerSpreadDemo } from './spread-demo';
import { ShimmerTextDemo } from './text-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, classes: readonly (readonly string[])[]])[] = [
  ['shimmer-text', ShimmerTextDemo, [['shimmer', 'text-muted-foreground']]],
  ['shimmer-color', ShimmerColorDemo, [['shimmer', '[--shimmer-color:var(--color-blue-500)]'], ['shimmer', '[--shimmer-color:#378ADD]']]],
  ['shimmer-duration', ShimmerDurationDemo, [['shimmer'], ['shimmer', '[--shimmer-duration:1s]']]],
  ['shimmer-spread', ShimmerSpreadDemo, [['shimmer', '[--shimmer-spread:--spacing(4)]'], ['shimmer', '[--shimmer-spread:--spacing(24)]']]],
  ['shimmer-angle', ShimmerAngleDemo, [['shimmer'], ['shimmer', '[--shimmer-angle:45deg]']]],
  ['shimmer-none', ShimmerNoneDemo, [['shimmer', 'md:[--shimmer-image:none]', 'md:[--shimmer-text-fill:currentColor]']]],
  ['shimmer-rtl', ShimmerRtlDemo, [['shimmer'], ['shimmer']]],
  ['shimmer-marker', ShimmerMarkerDemo, [['shimmer'], ['shimmer']]],
];

describe('shimmer page demos', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      expect((await checkAgentReady(bridge, fixture, key)).failures.join('\n')).toBe('');
    } finally {
      fixture.destroy();
    }
  });

  it.each(DEMOS)('%s shimmers each line of its text with the classes its section names', async (_key, demo, classes) => {
    const { container } = await render(demo);
    const lines = [...container.querySelectorAll('.shimmer')];
    expect(lines.map((line) => line.textContent?.trim()).every(Boolean)).toBe(true);
    expect(lines.map((line) => line.className.split(/\s+/))).toEqual(
      classes.map((expected) => expect.arrayContaining([...expected])),
    );
  });

  it('sweeps one line left to right and one right to left in the RTL demo', async () => {
    const { container } = await render(ShimmerRtlDemo);
    expect([...container.querySelectorAll('.shimmer')].map((line) => line.getAttribute('dir'))).toEqual(['ltr', 'rtl']);
  });

  it('shows two live statuses in the marker demo, the first with a spinner', async () => {
    const { container } = await render(ShimmerMarkerDemo);
    const statuses = within(container).getAllByRole('status');
    expect(statuses.map((status) => status.textContent?.trim())).toEqual(['Thinking...', 'Reading 4 files']);
    expect(statuses[0]!.querySelector('svg')).toBeTruthy();
    expect(statuses[1]!.getAttribute('data-variant')).toBe('separator');
  });
});
