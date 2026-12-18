// The demos of the quick-look page, as a reader sees them: each card with the name of its button, a
// press that opens the panel of that name, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { QuickLookDemo } from '../quick-look-demo';
import { QuickLookControlledDemo } from './controlled-demo';
import { QuickLookScrollDemo } from './scroll-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, names: readonly string[]])[] = [
  ['quick-look', QuickLookDemo, ['Temples in autumn', 'Cabins by the sea']],
  ['quick-look-scroll', QuickLookScrollDemo, ['What changed in March']],
  ['quick-look-controlled', QuickLookControlledDemo, ['Invoice 1042']],
];
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

describe('quick-look demos', () => {
  it.each(DEMOS)('%s opens the panel of each card', async (_key, demo, names) => {
    const { fixture } = await render(demo);
    for (const name of names) {
      await press(name);
      await fixture.whenStable();
      expect(screen.getByRole('dialog', { name })).toBeTruthy();
      await press('Close');
      await vi.waitFor(() => expect(document.querySelector('[role=dialog][data-open]')).toBeNull());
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

  it('likes a trip without a look at it', async () => {
    const { fixture } = await render(QuickLookDemo);
    await press('Like Kyoto');
    await fixture.whenStable();
    expect(screen.getByRole('button', { name: 'Like Kyoto' }).getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('[role=dialog][data-open]')).toBeNull();
  });

  it('opens the invoice from the button beside it, and closes it when it is paid', async () => {
    const { fixture } = await render(QuickLookControlledDemo);
    await press('Show from here');
    await fixture.whenStable();
    await press('Pay now');
    await vi.waitFor(() => expect(document.querySelector('[role=dialog][data-open]')).toBeNull());
    expect(screen.getByText('Paid')).toBeTruthy();
  });
});
