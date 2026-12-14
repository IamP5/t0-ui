// The demos of the toolbar page, as a reader sees them: one toolbar with a name, the order its arrow
// keys go in, the zoom that a select and two buttons share, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ToolbarDemo } from '../toolbar-demo';
import { ToolbarDisabledDemo } from './disabled-demo';
import { ToolbarFieldsDemo } from './fields-demo';
import { ToolbarGroupsDemo } from './groups-demo';
import { ToolbarLinksDemo } from './links-demo';
import { ToolbarMenusDemo } from './menus-demo';
import { ToolbarVerticalDemo } from './vertical-demo';

const right = '{ArrowRight}';
// Every demo with the items the arrow keys of its first toolbar visit, in order.
const DEMOS: readonly (readonly [name: string, demo: Type<unknown>, key: string, items: readonly string[]])[] = [
  ['toolbar', ToolbarDemo, right, ['Bold', 'Italic', 'Underline', 'Insert link', 'Comment']],
  ['toolbar-groups', ToolbarGroupsDemo, right, ['Cut', 'Copy', 'Paste', 'Undo', 'Redo']],
  ['toolbar-menus', ToolbarMenusDemo, right, ['Share', 'Smaller', 'Zoom', 'Larger']],
  ['toolbar-fields', ToolbarFieldsDemo, right, ['Find', 'Previous match', 'Next match', 'Done']],
  ['toolbar-links', ToolbarLinksDemo, right, ['Approve', 'Files', 'Commits']],
  ['toolbar-vertical', ToolbarVerticalDemo, '{ArrowDown}', ['Select', 'Draw', 'Shape', 'Delete']],
  ['toolbar-disabled', ToolbarDisabledDemo, right, ['Reply', 'Archive']],
];

const focused = () => document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent!.trim();

describe('toolbar demos', () => {
  it.each(DEMOS)('%s is one tab stop whose arrow keys visit each item and come round', async (_key, demo, key, items) => {
    const user = userEvent.setup();
    const { getAllByRole } = await render(demo);
    for (const bar of getAllByRole('toolbar')) expect(bar.getAttribute('aria-label')).toBeTruthy();
    await user.tab();
    const first = focused();
    const seen = [first];
    for (let step = 1; step < items.length; step++) {
      await user.keyboard(key);
      seen.push(focused());
    }
    expect(seen).toEqual(items);
    await user.keyboard(key);
    expect(focused()).toBe(first);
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

  it('steps the zoom, and disables a button at its end without taking focus from it', async () => {
    const user = userEvent.setup();
    const { container } = await render(ToolbarMenusDemo);
    const larger = screen.getByRole('button', { name: 'Larger' });
    const zoom = () => container.querySelector('[t0SelectValue]')!.textContent!.trim();
    expect(zoom()).toBe('100%');
    await user.click(larger);
    await user.click(larger);
    expect([zoom(), larger.getAttribute('aria-disabled'), document.activeElement]).toEqual(['200%', 'true', larger]);
  });
});
