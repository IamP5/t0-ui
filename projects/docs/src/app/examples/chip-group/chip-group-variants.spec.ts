// The demos of the chip group page, as a reader sees them: each chip with its name and its state, a
// press that changes it, the list the filter demo keeps, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ChipGroupDemo } from '../chip-group-demo';
import { ChipGroupDisabledDemo } from './disabled-demo';
import { ChipGroupFilterDemo } from './filter-demo';
import { ChipGroupIconsDemo } from './icons-demo';
import { ChipGroupSingleDemo } from './single-demo';

// Every demo with the name of each of its chips, `*` after the name of one selected at first.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, chips: readonly string[]])[] = [
  ['chip-group', ChipGroupDemo, ['Design*', 'Engineering', 'Motion*', 'Accessibility', 'Typography', 'Color']],
  ['chip-group-single', ChipGroupSingleDemo, ['Open*', 'Closed', 'Merged']],
  ['chip-group-icons', ChipGroupIconsDemo, ['Car', 'Bus*', 'Bike']],
  ['chip-group-filter', ChipGroupFilterDemo, ['Images*', 'Documents', 'Videos']],
  ['chip-group-disabled', ChipGroupDisabledDemo, ['Small*', 'Medium', 'Sold out', 'Cotton*', 'Linen']],
];

const chipsOf = (container: Element): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('button[t0Chip]')];
const shown = (chip: HTMLElement): string => `${chip.textContent!.trim()}${chip.getAttribute('aria-pressed') === 'true' ? '*' : ''}`;
const press = (name: string) => userEvent.setup().click(screen.getByRole('button', { name }));

describe('chip group demos', () => {
  it.each(DEMOS)('%s draws its chips with their names and state, and a mark in each', async (_key, demo, chips) => {
    const { container, getAllByRole } = await render(demo);
    expect(chipsOf(container).map(shown)).toEqual(chips);
    for (const group of getAllByRole('group')) expect(group.getAttribute('aria-label')).toBeTruthy();
    for (const chip of chipsOf(container)) expect(chip.querySelectorAll('[data-show="selected"]')).toHaveLength(1);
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

  it('keeps one status selected, also when a person presses it again', async () => {
    const { container } = await render(ChipGroupSingleDemo);
    await press('Merged');
    await press('Merged');
    expect(chipsOf(container).map(shown)).toEqual(['Open', 'Closed', 'Merged*']);
  });

  it('filters the list by the selected kinds, and shows all of it with none', async () => {
    const { container } = await render(ChipGroupFilterDemo);
    const files = () => [...container.querySelectorAll('li')].map((file) => file.textContent);
    expect(files()).toEqual(['harbor.png', 'portrait.jpg']);
    await press('Videos');
    expect(files()).toEqual(['harbor.png', 'launch.mp4', 'portrait.jpg']);
    await press('Videos');
    await press('Images');
    expect(files()).toHaveLength(4);
  });

  it('changes no disabled chip', async () => {
    const { container } = await render(ChipGroupDisabledDemo);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    for (const name of ['Sold out', 'Cotton', 'Linen']) await user.click(screen.getByRole('button', { name }));
    expect(chipsOf(container).map(shown)).toEqual(['Small*', 'Medium', 'Sold out', 'Cotton*', 'Linen']);
  });
});
