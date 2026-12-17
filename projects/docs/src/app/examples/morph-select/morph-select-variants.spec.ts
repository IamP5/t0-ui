// The demos of the morph-select page, as a reader sees them: each trigger with its name and its value,
// and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { MorphSelectDemo } from '../morph-select-demo';
import { MorphSelectFormDemo } from './form-demo';
import { MorphSelectGroupsDemo } from './groups-demo';
import { MorphSelectRtlDemo } from './rtl-demo';
import { MorphSelectScrollableDemo } from './scrollable-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string, value: string, options: number])[] = [
  ['morph-select', MorphSelectDemo, 'Plan', 'Team', 3],
  ['morph-select-groups', MorphSelectGroupsDemo, 'Region', 'Select a region', 5],
  ['morph-select-scrollable', MorphSelectScrollableDemo, 'Start', '14:00', 24],
  ['morph-select-form', MorphSelectFormDemo, 'Role', 'Select a role', 3],
  ['morph-select-rtl', MorphSelectRtlDemo, 'الحجم', 'متوسط', 3],
];

// jsdom draws no popover, not even one that is open.
beforeAll(() =>
  document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' })),
);

describe('morph-select demos', () => {
  it.each(DEMOS)('%s has a named trigger with its value, and opens its options', async (_key, demo, name, value, options) => {
    await render(demo);
    const trigger = screen.getByRole('combobox', { name });
    expect(trigger.textContent?.trim()).toBe(value);
    await userEvent.setup().click(trigger);
    await settle();
    expect(screen.getAllByRole('option')).toHaveLength(options);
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

  it('shows the name of the chosen plan in the trigger, without its price', async () => {
    const user = userEvent.setup();
    await render(MorphSelectDemo);
    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    await user.click(trigger);
    await settle();
    await user.click(screen.getByRole('option', { name: /Scale/ }));
    await settle();
    expect(trigger.textContent?.trim()).toBe('Scale');
  });
});
