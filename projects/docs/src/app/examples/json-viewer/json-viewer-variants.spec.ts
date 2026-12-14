// The demos of the json-viewer page, as a reader sees them: the rows each one opens with, what its
// buttons and its last row do, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { JsonViewerDemo } from '../json-viewer-demo';
import { JsonViewerColorsDemo } from './colors-demo';
import { JsonViewerControllerDemo } from './controller-demo';
import { JsonViewerLongDemo } from './long-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, tree: string, rows: number])[] = [
  ['json-viewer', JsonViewerDemo, 'Order', 13],
  ['json-viewer-controller', JsonViewerControllerDemo, 'Package', 5],
  ['json-viewer-long', JsonViewerLongDemo, 'Readings', 7],
  ['json-viewer-colors', JsonViewerColorsDemo, 'Session', 6],
];
const rows = () => screen.getAllByRole('treeitem');

describe('json-viewer demos', () => {
  it.each(DEMOS)('%s draws a named tree with its first rows', async (_key, demo, tree, count) => {
    await render(demo);
    expect(screen.getByRole('tree', { name: tree })).toBeTruthy();
    expect(rows()).toHaveLength(count);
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

  it('opens and closes the package with the two buttons', async () => {
    const user = userEvent.setup();
    await render(JsonViewerControllerDemo);
    await user.click(screen.getByRole('button', { name: 'Expand all' }));
    await vi.waitFor(() => expect(rows()).toHaveLength(10));
    await user.click(screen.getByRole('button', { name: 'Collapse all' }));
    await vi.waitFor(() => expect(rows()).toHaveLength(1));
  });

  it('shows five more readings at a time', async () => {
    const user = userEvent.setup();
    await render(JsonViewerLongDemo);
    await user.click(screen.getByText(/^Show 5 more/));
    expect(rows()).toHaveLength(12);
  });
});
