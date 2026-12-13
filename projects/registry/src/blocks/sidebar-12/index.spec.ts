// jsdom has no layout and no stylesheet. Not covered: the calendar's cell sizes and the painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar12 } from './index';

const bridge = probeBridge();

it('shows a calendar and opens the first calendar list', async () => {
  const { fixture } = await render(Sidebar12);
  const sidebar = screen.getByRole('complementary', { name: 'Calendars' });
  expect(within(sidebar).getByRole('grid')).toBeInTheDocument();
  expect(within(sidebar).getByRole('button', { name: 'Personal' })).toBeVisible();
  expect(within(sidebar).queryByRole('button', { name: 'Holidays' })).toBeNull();
  await userEvent.click(within(sidebar).getByRole('button', { name: 'Favorites' }));
  fixture.detectChanges();
  expect(within(sidebar).getByRole('button', { name: 'Holidays' })).toBeVisible();
  // The first two of every list are checked, folded or not.
  const checked = [...sidebar.querySelectorAll('[data-active="true"]')].map((box) => box.parentElement!.textContent!.trim());
  expect(checked).toEqual(['Personal', 'Work', 'Holidays', 'Birthdays', 'Travel', 'Reminders']);
});

// The bridge matches a name by whole words, against labels and against the text of the row around
// a control, and shadcn's sample data shares words between rows (a parent row also holds its open
// sub-rows). These names collide in shadcn's own markup and are kept as shadcn writes them; any
// other failure fails the spec.
const KNOWN = new Set<string>([
  // The sidebar is named Calendars, and so is the first list.
  'Calendars',
]);

it('is agent-ready but for the names shadcn shares', async () => {
  const { fixture } = await render(Sidebar12);
  await fixture.whenStable();
  const { failures } = await checkAgentReady(bridge, fixture, 'block');
  const label = (failure: string) => /^block: "(.+?)" names/.exec(failure)?.[1] ?? '';
  expect(failures.filter((failure) => !KNOWN.has(label(failure))).join('\n')).toBe('');
});
