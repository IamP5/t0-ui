// The demos of the segmented control page, as a reader sees them: each item with its name and its
// checked state, a press and an arrow key that move the choice, and each demo clean through ui-sdk's
// bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { SegmentedControlDemo } from '../segmented-control-demo';
import { SegmentedControlDisabledDemo } from './disabled-demo';
import { SegmentedControlFullWidthDemo } from './full-width-demo';
import { SegmentedControlIconsDemo } from './icons-demo';
import { SegmentedControlOverflowDemo } from './overflow-demo';
import { SegmentedControlSizesDemo } from './sizes-demo';

// Every demo with the name of each of its items, `*` after the name of one checked at first.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, items: readonly string[]])[] = [
  ['segmented-control', SegmentedControlDemo, ['Day', 'Week*', 'Month', 'Year']],
  [
    'segmented-control-sizes',
    SegmentedControlSizesDemo,
    ['Left*', 'Center', 'Right', 'Left*', 'Center', 'Right', 'Left*', 'Center', 'Right'],
  ],
  ['segmented-control-icons', SegmentedControlIconsDemo, ['Light*', 'Dark', 'System', 'Use light*', 'Use dark', 'Use system']],
  ['segmented-control-disabled', SegmentedControlDisabledDemo, ['Public', 'Private*', 'Monthly*', 'Yearly', 'Lifetime']],
  ['segmented-control-full-width', SegmentedControlFullWidthDemo, ['Standard*', 'Express', 'Pickup']],
  ['segmented-control-overflow', SegmentedControlOverflowDemo, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday*', 'Saturday']],
];

const itemsOf = (container: Element): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('button[t0SegmentedControlItem]')];
const shown = (item: HTMLElement): string =>
  `${item.getAttribute('aria-label') ?? item.textContent!.trim()}${item.getAttribute('aria-checked') === 'true' ? '*' : ''}`;

describe('segmented control demos', () => {
  it.each(DEMOS)('%s draws its items with their names and checked state, and one indicator in each control', async (_key, demo, items) => {
    const { container, getAllByRole } = await render(demo);
    expect(itemsOf(container).map(shown)).toEqual(items);
    for (const control of getAllByRole('radiogroup')) {
      expect(control.getAttribute('aria-label') ?? control.getAttribute('aria-labelledby')).toBeTruthy();
      expect(control.querySelectorAll('[t0SegmentedControlIndicator][data-visible]')).toHaveLength(1);
    }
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

  it('moves the choice with a press and an arrow key', async () => {
    const user = userEvent.setup();
    const { container } = await render(SegmentedControlDemo);
    await user.click(screen.getByRole('radio', { name: 'Day' }));
    await user.keyboard('{ArrowLeft}');
    expect(itemsOf(container).map(shown)).toEqual(['Day', 'Week', 'Month', 'Year*']);
  });

  it('gives each control of the sizes demo its own height', async () => {
    const { getAllByRole } = await render(SegmentedControlSizesDemo);
    const heights = getAllByRole('radiogroup').map((control) => /\]:(h-\d+)/.exec(control.className)?.[1]);
    expect(heights).toEqual(['h-7', 'h-8', 'h-9']);
  });

  it('keeps the choice of a disabled control, and skips a disabled item', async () => {
    const user = userEvent.setup();
    const { container } = await render(SegmentedControlDisabledDemo);
    await user.click(screen.getByRole('radio', { name: 'Public' }));
    await user.click(screen.getByRole('radio', { name: 'Yearly' }));
    await user.keyboard('{ArrowRight}');
    expect(itemsOf(container).map(shown)).toEqual(['Public', 'Private*', 'Monthly*', 'Yearly', 'Lifetime']);
  });

  it('names the full-width control by the label of its field', async () => {
    await render(SegmentedControlFullWidthDemo);
    const control = screen.getByRole('radiogroup', { name: 'Delivery' });
    expect(document.getElementById(control.getAttribute('aria-describedby')!)!.textContent).toBe('Express orders leave the same day.');
    expect([control.classList.contains('w-full'), control.classList.contains('w-fit')]).toEqual([true, false]);
  });
});
