// jsdom has no layout and no stylesheet. Not covered: the indents and the painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar11 } from './index';

const bridge = probeBridge();

it('opens components and ui, marks button.tsx and folds the rest', async () => {
  const { fixture } = await render(Sidebar11);
  const sidebar = screen.getByRole('complementary', { name: 'Files' });
  expect(within(sidebar).getByRole('button', { name: 'button.tsx' })).toHaveAttribute('data-active');
  expect(within(sidebar).getByRole('button', { name: 'card.tsx' })).toBeVisible();
  expect(within(sidebar).queryByRole('button', { name: 'route.ts' })).toBeNull();
  await userEvent.click(within(sidebar).getByRole('button', { name: 'app' }));
  await userEvent.click(within(sidebar).getByRole('button', { name: 'api' }));
  await userEvent.click(within(sidebar).getByRole('button', { name: 'hello' }));
  fixture.detectChanges();
  expect(within(sidebar).getByRole('button', { name: 'route.ts' })).toBeVisible();
});

// The bridge matches a name by whole words, against labels and against the text of the row around
// a control, and shadcn's sample data shares words between rows (a parent row also holds its open
// sub-rows). These names collide in shadcn's own markup and are kept as shadcn writes them; any
// other failure fails the spec.
const KNOWN = new Set<string>([
  // A folder's row holds the files it shows, and the changes list names files of the tree.
  'app', 'api', 'hello', 'route.ts', 'page.tsx', 'layout.tsx', 'components', 'ui', 'button.tsx', 'card.tsx',
  'README.md',
]);

it('is agent-ready but for the names shadcn shares', async () => {
  const { fixture } = await render(Sidebar11);
  await fixture.whenStable();
  const { failures } = await checkAgentReady(bridge, fixture, 'block');
  const label = (failure: string) => /^block: "(.+?)" names/.exec(failure)?.[1] ?? '';
  expect(failures.filter((failure) => !KNOWN.has(label(failure))).join('\n')).toBe('');
});
