// jsdom has no layout and no stylesheet. Not covered: the dialog's size, the sidebar hidden below md
// and the painted styles.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Sidebar13 } from './index';

const bridge = probeBridge();

it('opens the settings dialog with Messages & media active', async () => {
  const { fixture } = await render(Sidebar13);
  await fixture.whenStable();
  const dialog = await screen.findByRole('dialog', { name: 'Settings' });
  const active = [...dialog.querySelectorAll('[data-sidebar="menu-button"][data-active]')];
  expect(active.map((link) => link.textContent!.trim())).toEqual(['Messages & media']);
  expect(dialog.querySelectorAll('[data-sidebar="menu-button"]')).toHaveLength(12);
  await userEvent.keyboard('{Escape}');
  fixture.detectChanges();
  await fixture.whenStable();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Open Dialog' })).toBeInTheDocument();
});

// The bridge matches a name by whole words, against labels and against the text of the row around
// a control, and shadcn's sample data shares words between rows (a parent row also holds its open
// sub-rows). These names collide in shadcn's own markup and are kept as shadcn writes them; any
// other failure fails the spec.
const KNOWN = new Set<string>([
  // The dialog is titled Settings, and the breadcrumb links to Settings.
  'Settings',
]);

it('is agent-ready but for the names shadcn shares', async () => {
  const { fixture } = await render(Sidebar13);
  await fixture.whenStable();
  const { failures } = await checkAgentReady(bridge, fixture, 'block');
  const label = (failure: string) => /^block: "(.+?)" names/.exec(failure)?.[1] ?? '';
  expect(failures.filter((failure) => !KNOWN.has(label(failure))).join('\n')).toBe('');
});
