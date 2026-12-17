// The demos of the hold-to-confirm page, as a reader sees them: each button with its name, a short
// press that does nothing and a hold that confirms, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { HoldToConfirmDemo } from '../hold-to-confirm-demo';
import { HoldToConfirmDisabledDemo } from './disabled-demo';
import { HoldToConfirmDoneDemo } from './done-demo';
import { HoldToConfirmDurationDemo } from './duration-demo';
import { HoldToConfirmFullWidthDemo } from './full-width-demo';
import { HoldToConfirmRingDemo } from './ring-demo';
import { HoldToConfirmSizesDemo } from './sizes-demo';
import { HoldToConfirmVariantsDemo } from './variants-demo';

// Every demo with the name of each of its buttons at rest.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, names: readonly string[]])[] = [
  ['hold-to-confirm', HoldToConfirmDemo, ['Hold to empty', 'Put the files back']],
  ['hold-to-confirm-ring', HoldToConfirmRingDemo, ['Hold to sign out everywhere']],
  ['hold-to-confirm-done', HoldToConfirmDoneDemo, ['Hold to publish the page', 'Take it back']],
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
  it.each(DEMOS)('%s draws its buttons with their names', async (_key, demo, names) => {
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

  /** Holds the button down until the page says so. */
  const hold = async (name: string, until: () => unknown) => {
    const user = userEvent.setup();
    await user.pointer({ target: screen.getByRole('button', { name }), keys: '[MouseLeft>]' });
    await vi.waitFor(until, { timeout: 3000 });
    await user.pointer({ keys: '[/MouseLeft]' });
  };

  it('empties the trash after a hold and not after a click, and then has nothing more to delete', async () => {
    const { container, fixture } = await render(HoldToConfirmDemo);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Hold to empty' }));
    await fixture.whenStable();
    expect(screen.getByText('12 files in the trash')).toBeTruthy();
    expect(shown(container)).toEqual(['Hold to empty', 'Put the files back']);
    await hold('Hold to empty', () => screen.getByText('The trash is empty'));
    expect(screen.getByRole('button', { name: 'Hold to empty' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('says that the page is published, and takes it back', async () => {
    const { container, fixture } = await render(HoldToConfirmDoneDemo);
    await hold('Hold to publish the page', () => expect(shown(container)).toEqual(['Published', 'Take it back']));
    await userEvent.setup().click(screen.getByRole('button', { name: 'Take it back' }));
    await fixture.whenStable();
    expect(shown(container)).toEqual(['Hold to publish the page', 'Take it back']);
  });
});
