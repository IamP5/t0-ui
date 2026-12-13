// jsdom has no layout and no stylesheet, and its viewport counts as wide. Not covered: the widths of
// the two sidebars, the icon strip left when collapsed, the mobile sheet and the painted styles.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar09 } from './index';

const bridge = probeBridge();
const mails = () => document.querySelectorAll('[data-sidebar="group-content"] > a');

it('opens on the inbox, with ten mails', async () => {
  await render(Sidebar09);
  expect(screen.getByRole('button', { name: 'Inbox' })).toHaveAttribute('data-active');
  expect(mails()).toHaveLength(10);
  expect(screen.getByRole('complementary', { name: 'Mail' })).toHaveAttribute('data-collapsible', '');
});

it('picks a folder, deals five to ten mails and opens a collapsed sidebar', async () => {
  const { fixture } = await render(Sidebar09);
  const sidebar = screen.getByRole('complementary', { name: 'Mail' });
  await userEvent.click(document.querySelector<HTMLElement>('[data-sidebar="trigger"]')!);
  fixture.detectChanges();
  expect(sidebar).toHaveAttribute('data-state', 'collapsed');
  await userEvent.click(screen.getByRole('button', { name: 'Drafts' }));
  fixture.detectChanges();
  expect(sidebar).toHaveAttribute('data-state', 'expanded');
  expect(screen.getByRole('button', { name: 'Drafts' })).toHaveAttribute('data-active');
  expect(screen.getByRole('button', { name: 'Inbox' })).not.toHaveAttribute('data-active');
  expect(sidebar.querySelector('[data-sidebar="header"] .text-base')).toHaveTextContent('Drafts');
  expect(mails().length).toBeGreaterThanOrEqual(5);
  expect(mails().length).toBeLessThanOrEqual(10);
});

// The bridge matches a name by whole words, against labels and against the text of the row around
// a control, and shadcn's sample data shares words between rows (a parent row also holds its open
// sub-rows). These names collide in shadcn's own markup and are kept as shadcn writes them; any
// other failure fails the spec.
const KNOWN = new Set<string>([
  // Emily Davis's mail says 'sent over'.
  'Sent',
]);

it('is agent-ready but for the names shadcn shares', async () => {
  const { fixture } = await render(Sidebar09);
  await fixture.whenStable();
  const { failures } = await checkAgentReady(bridge, fixture, 'block');
  const label = (failure: string) => /^block: "(.+?)" names/.exec(failure)?.[1] ?? '';
  expect(failures.filter((failure) => !KNOWN.has(label(failure))).join('\n')).toBe('');
});
