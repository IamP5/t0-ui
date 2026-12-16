// The demos of the shortcut recorder page, as a reader uses them: keys that run an action, keys that
// are refused, a button that clears, a single key and a locked field, and each demo clean through
// ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ShortcutRecorderDemo } from '../shortcut-recorder-demo';
import { ShortcutRecorderClearDemo } from './clear-demo';
import { ShortcutRecorderConflictDemo } from './conflict-demo';
import { ShortcutRecorderDisabledDemo } from './disabled-demo';
import { ShortcutRecorderRunDemo } from './run-demo';
import { ShortcutRecorderSingleKeyDemo } from './single-key-demo';
import { PAGE_TEXT } from '../../../../../registry/testing/announcers';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['shortcut-recorder', ShortcutRecorderDemo],
  ['shortcut-recorder-run', ShortcutRecorderRunDemo],
  ['shortcut-recorder-conflict', ShortcutRecorderConflictDemo],
  ['shortcut-recorder-clear', ShortcutRecorderClearDemo],
  ['shortcut-recorder-single-key', ShortcutRecorderSingleKeyDemo],
  ['shortcut-recorder-disabled', ShortcutRecorderDisabledDemo],
];

// jsdom is no Apple platform, so the main modifier is Control.
const recorder = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

describe('shortcut recorder demos', () => {
  it('runs the action with the recorded keys, and not while they are recorded', async () => {
    const user = userEvent.setup();
    await render(ShortcutRecorderRunDemo);
    const points = () => screen.getByText(/^Points:/).textContent;
    await user.keyboard('{Control>}{Shift>}p{/Shift}{/Control}');
    expect(points()).toBe('Points: 1');
    await user.click(recorder('Add a point'));
    await user.keyboard('{Control>}{Shift>}p{/Shift}{/Control}');
    expect(points()).toBe('Points: 1');
    await user.click(recorder('Add a point'));
    await user.keyboard('{Control>}j{/Control}');
    expect(points()).toBe('Points: 1');
    await user.keyboard('{Control>}j{/Control}');
    expect(points()).toBe('Points: 2');
  });

  it('refuses the keys of another action, and takes the next ones', async () => {
    const user = userEvent.setup();
    await render(ShortcutRecorderConflictDemo);
    await user.click(recorder('Insert a link'));
    await user.keyboard('{Control>}b{/Control}');
    expect(screen.getByText('Bold has these keys. Press others.')).toBeTruthy();
    await user.keyboard('{Control>}l{/Control}');
    expect(screen.queryByText(/has these keys/, PAGE_TEXT)).toBeNull();
    expect(screen.getByRole('button', { name: 'Insert a link Control L' })).toBeTruthy();
  });

  it('clears one shortcut of a list', async () => {
    const user = userEvent.setup();
    await render(ShortcutRecorderClearDemo);
    const clear = screen.getByRole('button', { name: 'Clear Duplicate' });
    clear.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Duplicate None' })).toBeTruthy();
    // It is disabled now, and its press loses no focus.
    expect(clear.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(clear);
    expect(screen.getByRole('button', { name: 'New file Control Alt N' })).toBeTruthy();
  });

  it('takes one key alone', async () => {
    const user = userEvent.setup();
    await render(ShortcutRecorderSingleKeyDemo);
    await user.click(recorder('Jump'));
    await user.keyboard('j');
    expect(screen.getByRole('button', { name: 'Jump J' })).toBeTruthy();
  });

  it('cannot be used in a disabled field', async () => {
    await render(ShortcutRecorderDisabledDemo);
    expect((recorder('Lock the screen') as HTMLButtonElement).disabled).toBe(true);
    expect((recorder('Take a note') as HTMLButtonElement).disabled).toBe(false);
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
});
