// The demos of the confirm-morph page, as a reader sees them: each trigger with its name, a press that
// asks and a second one that acts, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ConfirmMorphDemo } from '../confirm-morph-demo';
import { ConfirmMorphFullWidthDemo } from './full-width-demo';
import { ConfirmMorphIconDemo } from './icon-demo';
import { ConfirmMorphPendingDemo } from './pending-demo';
import { ConfirmMorphSizesDemo } from './sizes-demo';
import { ConfirmMorphTimeoutDemo } from './timeout-demo';
import { PAGE_TEXT } from '../../../../../registry/testing/announcers';

// Every demo with the name of each of its buttons at rest.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, names: readonly string[]])[] = [
  ['confirm-morph', ConfirmMorphDemo, ['Delete']],
  ['confirm-morph-icon', ConfirmMorphIconDemo, ['Revoke Laptop', 'Revoke Build server', 'Revoke Old phone']],
  ['confirm-morph-sizes', ConfirmMorphSizesDemo, ['Clear', 'Leave', 'End', 'Reset']],
  ['confirm-morph-timeout', ConfirmMorphTimeoutDemo, ['Stop']],
  ['confirm-morph-full-width', ConfirmMorphFullWidthDemo, ['Sign out of this workspace']],
  ['confirm-morph-pending', ConfirmMorphPendingDemo, ['Publish']],
];
// A click with no pointer, as a key or switch control sends it.
const press = (name: string) => screen.getByRole('button', { name }).click();

describe('confirm-morph demos', () => {
  it.each(DEMOS)('%s draws its buttons with their names, and asks nothing yet', async (_key, demo, names) => {
    const { container } = await render(demo);
    expect(within(container as HTMLElement).getAllByRole('button')).toHaveLength(names.length);
    for (const name of names) expect(screen.getByRole('button', { name })).toBeTruthy();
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

  it('deletes the drafts after Yes, and then has nothing more to delete', async () => {
    const { fixture } = await render(ConfirmMorphDemo);
    press('Delete');
    await fixture.whenStable();
    expect(screen.getByRole('group', { name: 'Sure?' })).toBeTruthy();
    expect(screen.getByText('4 drafts')).toBeTruthy();
    press('Yes');
    await fixture.whenStable();
    expect(screen.getByText('No drafts')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('takes one key off the list, and leaves the others after No', async () => {
    const { fixture } = await render(ConfirmMorphIconDemo);
    press('Revoke Laptop');
    await fixture.whenStable();
    press('No');
    await fixture.whenStable();
    expect(screen.getByText('Laptop')).toBeTruthy();
    press('Revoke Build server');
    await fixture.whenStable();
    press('Yes');
    await fixture.whenStable();
    expect(screen.queryByText('Build server', PAGE_TEXT)).toBeNull();
    expect(screen.getByText('Old phone')).toBeTruthy();
    // The button that had focus is gone with its row.
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Access keys');
  });
});
