// The tabs example, as a person and an agent meet it. projects/registry/test-setup.ts stubs the
// popover API and layout for jsdom, so this does not cover where the menu is placed (`align`),
// where the sliding indicator sits, the line and vertical looks, or any painted style.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../testing/agent';
import { TabsExample } from './tabs-example';

// One bridge for the file: it has no `destroy`. Outside a probe its `allow` lets every step run.
const bridge = probeBridge();

const ACCOUNT = 'Manage your account preferences and profile information.';
const SHORT_PANELS = [ACCOUNT, 'Update your password to keep your account secure.', 'Configure how you receive notifications and alerts.'];

interface TabList {
  /** The `aria-label` of the list, which is the name an agent sends. */
  readonly name: string;
  readonly frame: string;
  readonly variant: 'default' | 'line';
  readonly tabs: readonly string[];
  readonly disabled?: string;
  readonly vertical?: true;
  /** The text of each tab's panel, in tab order. */
  readonly panels?: readonly string[];
}

const LISTS: readonly TabList[] = [
  { name: 'Basic', frame: 'Basic', variant: 'default', tabs: ['Home', 'Settings'] },
  { name: 'Line only', frame: 'Line', variant: 'line', tabs: ['Overview', 'Analytics', 'Reports'] },
  { name: 'Alignment, default', frame: 'Variants Alignment', variant: 'default', tabs: ['Overview', 'Analytics'] },
  { name: 'Alignment, line', frame: 'Variants Alignment', variant: 'line', tabs: ['Overview', 'Analytics'] },
  { name: 'Disabled tab', frame: 'Disabled', variant: 'default', tabs: ['Home', 'Disabled'], disabled: 'Disabled' },
  { name: 'With icons', frame: 'With Icons', variant: 'default', tabs: ['Preview', 'Code'] },
  { name: 'Icon only', frame: 'Icon Only', variant: 'default', tabs: ['Home', 'Search', 'Settings'] },
  { name: 'Multiple', frame: 'Multiple', variant: 'default', tabs: ['Overview', 'Analytics', 'Reports', 'Settings'] },
  { name: 'Default with content', frame: 'With Content', variant: 'default', tabs: ['Account', 'Password', 'Notifications'], panels: SHORT_PANELS },
  { name: 'Line with content', frame: 'Line With Content', variant: 'line', tabs: ['Account', 'Password', 'Notifications'], panels: SHORT_PANELS },
  { name: 'Line disabled', frame: 'Line Disabled', variant: 'line', tabs: ['Overview', 'Analytics', 'Reports'], disabled: 'Reports' },
  {
    name: 'With dropdown',
    frame: 'With Dropdown',
    variant: 'default',
    tabs: ['Overview', 'Analytics', 'Reports'],
    panels: [
      'View your dashboard metrics and key performance indicators.',
      'Detailed analytics and insights about your data.',
      'Generate and view custom reports.',
    ],
  },
  {
    name: 'Vertical',
    frame: 'Vertical',
    variant: 'default',
    tabs: ['Account', 'Password', 'Notifications'],
    vertical: true,
    panels: [
      ACCOUNT,
      'Update your password to keep your account secure. Use a strong password with a mix of letters, numbers, and symbols.',
      'Configure how you receive notifications and alerts. Choose which types of notifications you want to receive and how you want to receive them.',
    ],
  },
];
const SWITCHABLE = LISTS.filter((list) => !list.disabled);
const WITH_DISABLED = LISTS.filter((list) => list.disabled);

const setup = async () => {
  const user = userEvent.setup();
  const view = await render(TabsExample);
  return { user, fixture: view.fixture, container: view.container };
};

const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await bridge.agent.act({ steps: [{ ref, action, args }] });
  await settle();
  return result;
};

const listOf = (list: TabList) => screen.getByRole('tablist', { name: list.name });
const tab = (list: TabList, name: string) => within(listOf(list)).getByRole('tab', { name });
const selected = (list: TabList) =>
  within(listOf(list))
    .getAllByRole('tab')
    .filter((element) => element.getAttribute('aria-selected') === 'true')
    .map((element) => element.textContent?.trim());
/** The text of every panel a person sees beside the list. A panel that is not selected stays in the page, hidden. */
const shown = (list: TabList) =>
  [...listOf(list).closest('[data-slot="tabs"]')!.querySelectorAll('[role="tabpanel"]')]
    .filter((panel) => !panel.hasAttribute('hidden'))
    .map((panel) => panel.textContent?.replace(/\s+/g, ' ').trim());

/** Asserts the one selected tab of a list, and the one panel shown where the list has panels. */
const expectSelected = (list: TabList, name: string) => {
  expect(selected(list), `selected tab of "${list.name}"`).toEqual([name]);
  if (list.panels) expect(shown(list), `panel of "${list.name}"`).toEqual([list.panels[list.tabs.indexOf(name)]]);
};

describe('TabsExample', () => {
  it('renders twelve titled frames, and every tab list and tab has a name', async () => {
    const { container } = await setup();
    expect([...container.querySelectorAll('[data-slot="example"] > div:first-child')].map((title) => title.textContent)).toEqual([
      'Basic',
      'Line',
      'Variants Alignment',
      'Disabled',
      'With Icons',
      'Icon Only',
      'Multiple',
      'With Content',
      'Line With Content',
      'Line Disabled',
      'With Dropdown',
      'Vertical',
    ]);
    expect(screen.getAllByRole('tablist').map((list) => list.getAttribute('aria-label'))).toEqual(LISTS.map((list) => list.name));

    for (const list of LISTS) {
      const element = listOf(list);
      expect(element.closest('[data-slot="example"]')!.firstElementChild).toHaveTextContent(list.frame);
      expect(element).toHaveAttribute('data-variant', list.variant);
      // A tab list is horizontal unless it says otherwise.
      if (list.vertical) expect(element).toHaveAttribute('aria-orientation', 'vertical');
      else expect(element).not.toHaveAttribute('aria-orientation');
      const tabs = within(element).getAllByRole('tab');
      expect(tabs.map((item) => item.textContent?.trim())).toEqual(list.tabs);
      for (const [index, item] of tabs.entries()) {
        expect(item).toHaveAccessibleName(list.tabs[index]);
        if (list.tabs[index] === list.disabled) expect(item).toHaveAttribute('aria-disabled', 'true');
        else expect(item).not.toHaveAttribute('aria-disabled');
      }
      expectSelected(list, list.tabs[0]!);
    }

    // Every icon is decorative: the icon-only tabs take their names from text a person does not see.
    const icons = [...container.querySelectorAll('svg')];
    expect(icons).toHaveLength(6);
    for (const icon of icons) expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'More options' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('is agent-ready: an agent finds the thirteen tab lists and the menu, each by a name of its own', async () => {
    const { fixture } = await setup();
    const entries = agentEntries(bridge.agent);
    expect(entries.map((entry) => `${entry.component} ${entry.label}`)).toEqual([
      ...LISTS.slice(0, 12).map((list) => `tabs ${list.name}`),
      'menu More options',
      'tabs Vertical',
    ]);
    for (const list of LISTS) {
      const entry = entries.find((candidate) => candidate.label === list.name)!;
      expect((entry['items'] as { label: string }[]).map((item) => item.label)).toEqual(list.tabs);
    }

    const result = await checkAgentReady(bridge, fixture, 'tabs-example');
    expect(result.failures).toEqual([]);
    expect([result.entries, result.probes, result.natives]).toEqual([14, 15, 36]);
  });

  it.each(SWITCHABLE)('$frame: "$name" switches through the agent and through the arrow keys', async (list) => {
    const { user } = await setup();
    const [next, previous, across] = list.vertical ? ['{ArrowDown}', '{ArrowUp}', '{ArrowRight}'] : ['{ArrowRight}', '{ArrowLeft}', '{ArrowDown}'];
    const last = list.tabs.at(-1)!;
    const beforeLast = list.tabs.at(-2)!;

    const result = await act(list.name, 'setValue', last);
    expect(result.ok, result.error?.message).toBe(true);
    expectSelected(list, last);
    expect(tab(list, last)).toHaveAttribute('tabindex', '0');
    expect(tab(list, beforeLast)).toHaveAttribute('tabindex', '-1');

    tab(list, last).focus();
    await user.keyboard(previous);
    await settle();
    expect(tab(list, beforeLast)).toHaveFocus();
    expectSelected(list, beforeLast);

    // An arrow of the other axis is not the list's key.
    await user.keyboard(across);
    await settle();
    expect(tab(list, beforeLast)).toHaveFocus();
    expectSelected(list, beforeLast);

    await user.keyboard(next);
    await settle();
    expect(tab(list, last)).toHaveFocus();
    expectSelected(list, last);

    // No other list moved with it.
    for (const other of LISTS) if (other !== list) expectSelected(other, other.tabs[0]!);
  });

  it.each(WITH_DISABLED)('$frame: "$name" never selects its disabled tab, for the agent or the keys', async (list) => {
    const { user } = await setup();
    const disabled = list.disabled!;
    const beforeDisabled = list.tabs.at(-2)!;

    const refused = await act(list.name, 'setValue', disabled);
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain(`"${disabled}" in ${list.name} (`);
    expect(refused.error?.message).toContain('is disabled');
    expectSelected(list, list.tabs[0]!);

    if (beforeDisabled !== list.tabs[0]) {
      const result = await act(list.name, 'setValue', beforeDisabled);
      expect(result.ok, result.error?.message).toBe(true);
      expectSelected(list, beforeDisabled);
    }

    // ui-sdk keeps a disabled tab in the arrow order, as the tabs pattern asks, and does not select it.
    tab(list, beforeDisabled).focus();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(tab(list, disabled)).toHaveFocus();
    expectSelected(list, beforeDisabled);
    await user.keyboard('{Enter}');
    await settle();
    expectSelected(list, beforeDisabled);

    // The arrows wrap past the disabled last tab to the first one, which they select.
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(tab(list, list.tabs[0]!)).toHaveFocus();
    expectSelected(list, list.tabs[0]!);
  });

  it('With Dropdown: the menu opens from the keyboard, lists its items, and gives focus back', async () => {
    const { user } = await setup();
    const trigger = screen.getByRole('button', { name: 'More options' });
    trigger.focus();
    await user.keyboard('{Enter}');
    await settle();
    const menu = screen.getByRole('menu');
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual(['Settings', 'Export', 'Archive']);
    expect(within(menu).getAllByRole('separator')).toHaveLength(1);
    expect(within(menu).getByRole('menuitem', { name: 'Settings' })).toHaveFocus();
    for (const item of within(menu).getAllByRole('menuitem')) expect(item).not.toHaveAttribute('data-agent-confirm');

    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('With Dropdown: an agent runs each item, which closes the menu and leaves the tabs alone', async () => {
    await setup();
    const list = LISTS.find((candidate) => candidate.name === 'With dropdown')!;
    await act(list.name, 'setValue', 'Analytics');
    for (const item of ['Settings', 'Export', 'Archive']) {
      const opened = await act('More options', 'setOpen', true);
      expect(opened.ok, opened.error?.message).toBe(true);
      expect(screen.getByRole('menuitem', { name: item })).toBeInTheDocument();

      const pressed = await act('More options', 'press', item);
      expect(pressed.ok, pressed.error?.message).toBe(true);
      expect(screen.getByRole('button', { name: 'More options' })).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    }
    expectSelected(list, 'Analytics');
  });
});
