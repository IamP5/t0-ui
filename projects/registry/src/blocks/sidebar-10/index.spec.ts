// jsdom has no layout and no stylesheet. Not covered: where the popover sits, the actions that show
// on hover and the painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar10 } from './index';

const bridge = probeBridge();

it('opens the page actions once it is drawn', async () => {
  const { fixture } = await render(Sidebar10);
  await fixture.whenStable();
  expect(await screen.findByRole('button', { name: 'Customize Page' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument();
});

it('lists ten favorites and opens a workspace from its toggle', async () => {
  const { fixture } = await render(Sidebar10);
  const sidebar = screen.getByRole('complementary', { name: 'Workspace' });
  expect(within(sidebar).getByRole('link', { name: 'Home' })).toHaveAttribute('data-active');
  expect(within(sidebar).getAllByRole('button', { name: /^More: / })).toHaveLength(10);
  expect(within(sidebar).queryByRole('link', { name: /Daily Journal/ })).toBeNull();
  await userEvent.click(within(sidebar).getByRole('button', { name: 'Pages of Personal Life Management' }));
  fixture.detectChanges();
  expect(within(sidebar).getByRole('link', { name: /Daily Journal & Reflection/ })).toBeVisible();
});

// The bridge matches a name by whole words, against labels and against the text of the row around
// a control, and shadcn's sample data shares words between rows (a parent row also holds its open
// sub-rows). These names collide in shadcn's own markup and are kept as shadcn writes them; any
// other failure fails the spec.
const KNOWN = new Set<string>([
  // Words a favorite, a workspace, its pages and their actions share.
  'Home', '🏠Personal Life Management', '💼Professional Development', '🎨Creative Projects',
  '🏡Home Management', '🧳Travel & Adventure', 'Calendar',
  // The page actions hold 'Move to' and 'Move to Trash', the sidebar 'Trash'.
  'Trash', 'Move to',
]);

it('is agent-ready but for the names shadcn shares', async () => {
  const { fixture } = await render(Sidebar10);
  await fixture.whenStable();
  const { failures } = await checkAgentReady(bridge, fixture, 'block');
  const label = (failure: string) => /^block: "(.+?)" names/.exec(failure)?.[1] ?? '';
  expect(failures.filter((failure) => !KNOWN.has(label(failure))).join('\n')).toBe('');
});
