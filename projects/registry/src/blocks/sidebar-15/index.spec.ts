// jsdom has no layout and no stylesheet. Not covered: the right sidebar hidden below lg, its sticky
// place, and the painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar15 } from './index';

const bridge = probeBridge();

it('draws a collapsible sidebar on the left and a fixed one on the right', async () => {
  const { fixture } = await render(Sidebar15);
  const left = screen.getByRole('complementary', { name: 'Workspace' });
  const right = screen.getByRole('complementary', { name: 'Calendars' });
  expect(left).toHaveAttribute('data-side', 'left');
  expect(right).not.toHaveAttribute('data-state');
  expect(within(right).getByRole('grid')).toBeInTheDocument();
  await userEvent.click(document.querySelector<HTMLElement>('[data-sidebar="trigger"]')!);
  fixture.detectChanges();
  expect(left).toHaveAttribute('data-state', 'collapsed');
  expect(right).toBeInTheDocument();
});

// The bridge matches a name by whole words, against labels and against the text of the row around
// a control, and shadcn's sample data shares words between rows (a parent row also holds its open
// sub-rows). These names collide in shadcn's own markup and are kept as shadcn writes them; any
// other failure fails the spec.
const KNOWN = new Set<string>([
  // Words a favorite, a workspace, its pages, their actions and the calendar lists share.
  'Home', '🏠Personal Life Management', '💼Professional Development', '🎨Creative Projects',
  '🏡Home Management', '🧳Travel & Adventure', 'Calendar', 'Personal', 'Family', 'Favorites', 'Travel',
]);

it('is agent-ready but for the names shadcn shares', async () => {
  const { fixture } = await render(Sidebar15);
  await fixture.whenStable();
  const { failures } = await checkAgentReady(bridge, fixture, 'block');
  const label = (failure: string) => /^block: "(.+?)" names/.exec(failure)?.[1] ?? '';
  expect(failures.filter((failure) => !KNOWN.has(label(failure))).join('\n')).toBe('');
});
