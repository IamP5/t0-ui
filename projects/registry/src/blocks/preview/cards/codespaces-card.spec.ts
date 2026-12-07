// projects/registry/test-setup.ts stubs the popover API and layout for jsdom, and jsdom applies no
// stylesheet. Not covered: where the menu and the tooltips are placed, the `hidden` class that
// keeps the Clone row out of sight, the spinner's animation, and painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { vi } from 'vitest';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { CodespacesCard } from './codespaces-card';

const bridge = probeBridge();

const REMOTES = [
  ['HTTPS', 'HTTPS URL', 'https://github.com/shadcn-ui/ui.git', 'Clone using the web URL.'],
  ['SSH', 'SSH URL', 'git@github.com:shadcn-ui/ui.git', 'Use a password-protected SSH key.'],
  ['GitHub CLI', 'CLI Command', 'gh repo clone shadcn-ui/ui', 'Work fast with our official CLI. Learn more'],
] as const;

const BUTTONS = [
  'Create a codespace on main',
  'Create Codespace',
  'Learn more about codespaces',
  'Which remote URL should I use?',
  'Copy the web address',
  'Copy the key address',
  'Copy the clone line',
  'Learn more about the official CLI',
  'Open with GitHub Desktop',
  'Download ZIP',
];

const setup = async () => {
  const user = userEvent.setup();
  const { fixture } = await render(CodespacesCard);
  await settle();
  return { user, fixture };
};

const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await bridge.agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
  await settle();
};

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();
const tabs = (list: string) =>
  within(screen.getByRole('tablist', { name: list, hidden: true }))
    .getAllByRole('tab', { hidden: true })
    .map((tab) => [text(tab), tab.getAttribute('aria-selected')]);
/** The panels a person sees: jsdom reads the `hidden` attribute of a closed panel. */
const panels = () => screen.getAllByRole('tabpanel').map((panel) => panel.getAttribute('aria-labelledby'));
const shownPanel = (tab: string) => {
  const id = screen.getByRole('tab', { name: tab }).id;
  return screen.getAllByRole('tabpanel').find((panel) => panel.getAttribute('aria-labelledby') === id)!;
};
const remote = () => {
  const field = screen.getByRole<HTMLInputElement>('textbox');
  return [
    field.getAttribute('aria-label') ?? text(document.querySelector(`label[for="${field.id}"]`)),
    field.value,
    field.readOnly,
    text(field.closest('[data-slot="field"]')?.querySelector('[data-slot="field-description"]')),
  ];
};
const create = () => screen.getByRole('button', { name: 'Create Codespace' });

describe('CodespacesCard', () => {
  it('opens on Codespaces: the row with its two icon buttons, the empty state, and who pays', async () => {
    await setup();
    expect(tabs('Code location')).toEqual([
      ['Codespaces', 'true'],
      ['Local', 'false'],
    ]);
    expect(panels()).toHaveLength(1);
    const panel = shownPanel('Codespaces');
    expect(text(panel.querySelector('[data-slot="item-title"]'))).toBe('Codespaces');
    expect(within(panel).getByText('Your workspaces in the cloud')).toBeVisible();
    expect(within(panel).getByRole('button', { name: 'Create a codespace on main' })).toHaveAttribute('data-size', 'icon-sm');
    expect(within(panel).getByRole('button', { name: 'Codespace options' })).toHaveAttribute('aria-expanded', 'false');
    expect(within(panel).getByText('No codespaces')).toBeVisible();
    expect(
      within(panel).getByText("You don't have any codespaces with this repository checked out"),
    ).toBeVisible();
    expect(create()).toBeEnabled();
    expect(create().querySelector('svg')).toBeNull();
    expect(within(panel).getByRole('link', { name: 'Learn more about codespaces' })).toHaveAttribute('href', '#learn-more');
    expect(text(panel.lastElementChild)).toBe('Codespace usage for this repository is paid for by shadcn.');
    expect(within(panel).getAllByRole('separator')).toHaveLength(2);
  });

  it('is agent-ready: two named tab sets, the menu, three read-only fields and ten buttons', async () => {
    const { fixture } = await setup();
    const ready = await checkAgentReady(bridge, fixture, 'codespaces-card');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([16, 14]);
    const entries = agentEntries(bridge.agent);
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['tabs', 'Code location'],
      ['button', 'Create a codespace on main'],
      ['menu', 'Codespace options'],
      ['button', 'Create Codespace'],
      ['button', 'Learn more about codespaces'],
      ['button', 'Which remote URL should I use?'],
      ['tabs', 'Clone method'],
      ['button', 'Copy the web address'],
      ['input', 'HTTPS URL'],
      ['button', 'Copy the key address'],
      ['input', 'SSH URL'],
      ['button', 'Copy the clone line'],
      ['input', 'CLI Command'],
      ['button', 'Learn more about the official CLI'],
      ['button', 'Open with GitHub Desktop'],
      ['button', 'Download ZIP'],
    ]);
    expect(entries.filter((entry) => entry.component === 'input').map((entry) => entry['value'])).toEqual(
      REMOTES.map(([, , value]) => value),
    );
  });

  it('shows the Local panel when an agent picks its tab: HTTPS first, then the two open-with buttons', async () => {
    await setup();
    await act('Code location', 'setValue', 'Local');
    expect(tabs('Code location')).toEqual([
      ['Codespaces', 'false'],
      ['Local', 'true'],
    ]);
    expect(tabs('Clone method')).toEqual([
      ['HTTPS', 'true'],
      ['SSH', 'false'],
      ['GitHub CLI', 'false'],
    ]);
    expect(remote()).toEqual(['HTTPS URL', REMOTES[0][2], true, REMOTES[0][3]]);
    const panel = shownPanel('Local');
    expect(within(panel).getByRole('button', { name: 'Copy the web address' })).toHaveAttribute('data-size', 'icon-xs');
    expect(within(panel).getByRole('button', { name: 'Which remote URL should I use?' }).closest('[data-slot="item"]')).toHaveClass(
      'hidden',
    );
    expect(within(panel).getByRole('button', { name: 'Open with GitHub Desktop' })).toHaveAttribute('data-variant', 'ghost');
    expect(within(panel).getByRole('button', { name: 'Download ZIP' })).toHaveAttribute('data-variant', 'ghost');
  });

  it('moves between Codespaces and Local with the arrow keys', async () => {
    const { user } = await setup();
    screen.getByRole('tab', { name: 'Codespaces' }).focus();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(screen.getByRole('tab', { name: 'Local' })).toHaveFocus();
    expect(tabs('Code location')).toEqual([
      ['Codespaces', 'false'],
      ['Local', 'true'],
    ]);
    expect(screen.getByText('No codespaces')).not.toBeVisible();
    await user.keyboard('{ArrowLeft}');
    await settle();
    expect(screen.getByText('No codespaces')).toBeVisible();
  });

  it.for(REMOTES)('shows the %s way to clone when its tab is picked', async ([tab, label, value, description]) => {
    await setup();
    await act('Code location', 'setValue', 'Local');
    await act('Clone method', 'setValue', tab);
    expect(screen.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
    expect(remote()).toEqual([label, value, true, description]);
  });

  it('links the GitHub CLI description to more reading', async () => {
    await setup();
    await act('Code location', 'setValue', 'Local');
    await act('Clone method', 'setValue', 'GitHub CLI');
    const link = screen.getByRole('link', { name: 'Learn more about the official CLI' });
    expect(link).toHaveAttribute('href', '#learn-more');
    expect(link).toHaveTextContent('Learn more');
  });

  it('does not let a person type over a clone address', async () => {
    const { user } = await setup();
    await act('Code location', 'setValue', 'Local');
    await user.click(screen.getByRole('textbox'));
    await user.keyboard('x');
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe(REMOTES[0][2]);
  });

  it('opens the options menu with six items in two groups, and a pick closes it', async () => {
    await setup();
    await act('Codespace options', 'setOpen', true);
    const trigger = screen.getByRole('button', { name: 'Codespace options' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('menu');
    expect(within(menu).getAllByRole('group').map((group) => within(group).getAllByRole('menuitem').map(text))).toEqual([
      ['New with options...', 'Configure container', 'Set up prebuilds'],
      ['Manage codespaces', 'Share deep link', 'What are codespaces?'],
    ]);
    expect(within(menu).getAllByRole('separator')).toHaveLength(1);
    expect(menu.querySelectorAll('[role="menuitem"] > svg[aria-hidden="true"]')).toHaveLength(6);
    await act('Codespace options', 'press', 'Share deep link');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the options menu from the keyboard, and Escape closes it and returns focus', async () => {
    const { user } = await setup();
    const trigger = screen.getByRole('button', { name: 'Codespace options' });
    trigger.focus();
    await user.keyboard('{Enter}');
    await settle();
    expect(screen.getByRole('menuitem', { name: 'New with options...' })).toHaveFocus();
    await user.keyboard('{Escape}');
    await settle();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('disables Create Codespace and shows a spinner for two seconds after a press', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const { fixture } = await render(CodespacesCard);
      const acting = bridge.agent.act({ steps: [{ ref: 'Create Codespace', action: 'press' }] });
      await vi.advanceTimersByTimeAsync(100);
      const result = await acting;
      expect(result.ok, result.error?.message).toBe(true);
      fixture.detectChanges();
      expect(create()).toBeDisabled();
      expect(create().querySelector('svg[data-slot="spinner"]')).toHaveAttribute('aria-hidden', 'true');

      await vi.advanceTimersByTimeAsync(1899);
      fixture.detectChanges();
      expect(create()).toBeDisabled();

      await vi.advanceTimersByTimeAsync(1);
      fixture.detectChanges();
      expect(create()).toBeEnabled();
      expect(create().querySelector('svg')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it.for(BUTTONS)('lets an agent press %s by its name', async (label) => {
    await setup();
    await act(label, 'press');
  });
});
