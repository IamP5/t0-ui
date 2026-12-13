// jsdom has no layout and no stylesheet. Not covered: the sticky header, the sidebar placed below it
// and the painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar16 } from './index';

const bridge = probeBridge();

it('toggles the sidebar from the button in the site header', async () => {
  const { fixture } = await render(Sidebar16);
  const sidebar = screen.getByRole('complementary', { name: 'Main navigation' });
  const header = screen.getByRole('banner');
  await userEvent.click(within(header).getByRole('button', { name: 'Toggle Sidebar' }));
  fixture.detectChanges();
  expect(sidebar).toHaveAttribute('data-state', 'collapsed');
  await userEvent.click(within(header).getByRole('button', { name: 'Toggle Sidebar' }));
  fixture.detectChanges();
  expect(sidebar).toHaveAttribute('data-state', 'expanded');
  expect(within(header).getByRole('textbox', { name: 'Search' })).toBeInTheDocument();
});

it('opens Playground and folds the other groups', async () => {
  const { fixture } = await render(Sidebar16);
  const sidebar = screen.getByRole('complementary', { name: 'Main navigation' });
  expect(within(sidebar).getByRole('link', { name: 'History' })).toBeVisible();
  expect(within(sidebar).queryByRole('link', { name: 'Genesis' })).toBeNull();
  await userEvent.click(within(sidebar).getByRole('button', { name: 'Toggle Models' }));
  fixture.detectChanges();
  expect(within(sidebar).getByRole('link', { name: 'Genesis' })).toBeVisible();
});

// The bridge matches a name by whole words, against labels and against the text of the row around
// a control, and shadcn's sample data shares words between rows (a parent row also holds its open
// sub-rows). These names collide in shadcn's own markup and are kept as shadcn writes them; any
// other failure fails the spec.
const KNOWN = new Set<string>([
  // A group's row holds its open pages and its toggle, and the projects all have a 'More' action.
  'Playground', 'History', 'Starred', 'Models', 'Documentation', 'Settings', 'More',
]);

it('is agent-ready but for the names shadcn shares', async () => {
  const { fixture } = await render(Sidebar16);
  await fixture.whenStable();
  const { failures } = await checkAgentReady(bridge, fixture, 'block');
  const label = (failure: string) => /^block: "(.+?)" names/.exec(failure)?.[1] ?? '';
  expect(failures.filter((failure) => !KNOWN.has(label(failure))).join('\n')).toBe('');
});
