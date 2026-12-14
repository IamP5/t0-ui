// The demos of the reorderable list page: each handle has the name of its item, the keys of the
// page's table move it, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ReorderableListDemo } from '../reorderable-list-demo';
import { ReorderableListDisabledDemo } from './disabled-demo';
import { ReorderableListGridDemo } from './grid-demo';
import { ReorderableListHorizontalDemo } from './horizontal-demo';
import { ReorderableListMenuDemo } from './menu-demo';
import { ReorderableListScrollDemo } from './scroll-demo';

const DEMOS: readonly (readonly [
  key: string,
  demo: Type<unknown>,
  list: string,
  first: string,
  items: number,
])[] = [
  ['reorderable-list', ReorderableListDemo, 'Play queue', 'Night Bus Home', 4],
  ['reorderable-list-grid', ReorderableListGridDemo, 'Widgets', 'Calendar', 6],
  ['reorderable-list-horizontal', ReorderableListHorizontalDemo, 'Columns', 'Name', 3],
  ['reorderable-list-scroll', ReorderableListScrollDemo, 'Chapters', 'The Harbor', 12],
  ['reorderable-list-menu', ReorderableListMenuDemo, 'Steps', 'Preheat the oven', 4],
  ['reorderable-list-disabled', ReorderableListDisabledDemo, 'Form fields', 'Email', 3],
];
const names = (container: Element) =>
  [...container.querySelectorAll('[data-slot="reorderable-list-handle"]')].map((handle) =>
    (handle.getAttribute('aria-label') ?? handle.textContent!.trim()).replace('Reorder ', ''),
  );

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it.
document.head.append(
  Object.assign(document.createElement('style'), {
    textContent: '[popover] { display: block !important }',
  }),
);

const isOff = async (name: string) =>
  (await screen.findByRole('menuitem', { name })).getAttribute('aria-disabled') === 'true';

describe('reorderable list demos', () => {
  it.each(DEMOS)('%s names its list and each handle', async (_key, demo, list, first, items) => {
    const { container } = await render(demo);
    expect(screen.getAllByRole('list', { name: list })).toHaveLength(1);
    expect(names(container)).toHaveLength(items);
    expect(names(container)[0]).toBe(first);
    expect(new Set(names(container)).size).toBe(items);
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

  it('moves a song with the keys', async () => {
    const user = userEvent.setup();
    const { container } = await render(ReorderableListDemo);
    await user.tab();
    await user.keyboard(' {ArrowDown} ');
    expect(names(container)).toEqual(['Paper Maps', 'Night Bus Home', 'Low Tide', 'Second Floor']);
  });

  it('moves a step from its menu, and offers no move past an end', async () => {
    const user = userEvent.setup();
    const { container } = await render(ReorderableListMenuDemo);
    await user.click(screen.getByRole('button', { name: 'Actions for Bake' }));
    expect(await isOff('Move down')).toBe(true);
    await user.click(screen.getByRole('menuitem', { name: 'Move to top' }));
    await waitFor(() => expect(names(container)[0]).toBe('Bake'));
    await user.click(screen.getByRole('button', { name: 'Actions for Bake' }));
    expect(await isOff('Move up')).toBe(true);
  });

  it('keeps the locked field where no key can pick it up', async () => {
    const user = userEvent.setup();
    const { container } = await render(ReorderableListDisabledDemo);
    await user.tab();
    await user.keyboard(' {ArrowDown} ');
    expect(names(container)).toEqual(['Email', 'Full name', 'Company']);
  });
});
