// The demos of the hold-to-confirm page, as a reader sees them: each button with its name, a short
// press that asks and a second one that confirms, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { HoldToConfirmDemo } from '../hold-to-confirm-demo';
import { HoldToConfirmDisabledDemo } from './disabled-demo';
import { HoldToConfirmDurationDemo } from './duration-demo';
import { HoldToConfirmFullWidthDemo } from './full-width-demo';
import { HoldToConfirmRingDemo } from './ring-demo';
import { HoldToConfirmSizesDemo } from './sizes-demo';
import { HoldToConfirmVariantsDemo } from './variants-demo';

// Every demo with the name of each of its buttons at rest.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, names: readonly string[]])[] = [
  ['hold-to-confirm', HoldToConfirmDemo, ['Hold to empty', 'Put the files back']],
  ['hold-to-confirm-ring', HoldToConfirmRingDemo, ['Hold to sign out everywhere']],
  ['hold-to-confirm-variants', HoldToConfirmVariantsDemo, ['Hold to delete', 'Hold to archive', 'Hold to publish']],
  [
    'hold-to-confirm-sizes',
    HoldToConfirmSizesDemo,
    ['Hold to remove tag', 'Hold to remove file', 'Hold to remove member', 'Hold to remove team'],
  ],
  ['hold-to-confirm-duration', HoldToConfirmDurationDemo, ['Hold to clear the draft', 'Hold to close the account']],
  ['hold-to-confirm-disabled', HoldToConfirmDisabledDemo, ['Hold to delete']],
  ['hold-to-confirm-full-width', HoldToConfirmFullWidthDemo, ['Hold to transfer']],
];

const shown = (container: Element): string[] => within(container as HTMLElement).getAllByRole('button').map((button) => button.textContent!.trim());

describe('hold-to-confirm demos', () => {
  it.each(DEMOS)('%s draws its buttons with their names, and asks nothing yet', async (_key, demo, names) => {
    const { container } = await render(demo);
    expect(shown(container)).toEqual(names);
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
      if (demo !== HoldToConfirmDisabledDemo) expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('empties the trash after a second press, and then has nothing more to delete', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(HoldToConfirmDemo);
    await user.click(screen.getByRole('button', { name: 'Hold to empty' }));
    await fixture.whenStable();
    expect(screen.getByRole('group', { name: 'Delete all files for good?' })).toBeTruthy();
    expect(screen.getByText('12 files in the trash')).toBeTruthy();
    // A click with no pointer, as a key or switch control sends it.
    screen.getByRole('button', { name: 'Delete all' }).click();
    await fixture.whenStable();
    expect(screen.getByText('The trash is empty')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hold to empty' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps the devices signed in after Cancel', async () => {
    const user = userEvent.setup();
    const { container, fixture } = await render(HoldToConfirmRingDemo);
    await user.click(screen.getByRole('button', { name: 'Hold to sign out everywhere' }));
    await fixture.whenStable();
    screen.getByRole('button', { name: 'Cancel' }).click();
    await fixture.whenStable();
    expect(shown(container)).toEqual(['Hold to sign out everywhere']);
    expect(screen.getByText('Signed in on 4 devices')).toBeTruthy();
  });
});
