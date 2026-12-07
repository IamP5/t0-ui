// jsdom applies no stylesheet and has no layout. Not covered: the two columns, the width and height
// each sidebar takes inside its card, and painted styles. The Command+B and Control+B shortcut is
// left out on purpose: two providers on one page register it twice, a defect of the sidebar part.
import type { ComponentFixture } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { SidebarNav } from './sidebar-nav';

const bridge = probeBridge();

async function act(fixture: ComponentFixture<unknown>, ...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  fixture.detectChanges();
  await fixture.whenStable();
  return result;
}

const SIDEBARS = [
  {
    name: 'Finance navigation',
    active: 'Dashboard',
    groups: [
      {
        label: 'Overview',
        items: [
          ['Dashboard', 'lucide-layout-dashboard'],
          ['Transactions', 'lucide-arrow-left-right'],
          ['Investments', 'lucide-trending-up'],
          ['Accounts', 'lucide-building-complex'],
          ['Spending', 'lucide-chart-pie'],
        ],
      },
      {
        label: 'Planning',
        items: [
          ['Goals', 'lucide-target'],
          ['Budget', 'lucide-wallet'],
          ['Reports', 'lucide-file-chart-column-increasing'],
          ['Documents', 'lucide-file-text'],
        ],
      },
    ],
  },
  {
    name: 'Settings navigation',
    active: 'Billing',
    groups: [
      {
        label: 'Account',
        items: [
          ['Profile', 'lucide-user'],
          ['Billing', 'lucide-credit-card'],
          ['Notifications', 'lucide-bell'],
          ['Security', 'lucide-shield'],
          ['Appearance', 'lucide-paintbrush'],
        ],
      },
      {
        label: 'Support',
        items: [
          ['Help Center', 'lucide-circle-question-mark'],
          ['Contact Us', 'lucide-message-square'],
          ['Documentation', 'lucide-book-open'],
          ['Status', 'lucide-activity'],
        ],
      },
    ],
  },
] as const;

const TITLES = SIDEBARS.flatMap((sidebar) => sidebar.groups.flatMap((group) => group.items.map(([title]) => title)));

// Each of these titles repeats a control of another card in the preview block, so its button
// keeps the title as its text and takes a name that starts with it.
const NAMES: Partial<Record<string, string>> = {
  Transactions: 'Open Transactions',
  Goals: 'Open Goals',
  Billing: 'Open Billing',
  Notifications: 'Open Notifications',
  Security: 'Open Security',
};
const nameOf = (title: string) => NAMES[title] ?? title;

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();

/** What each card draws: its sidebar's name, then each group's label with its buttons and their icons. */
const drawn = (container: Element) =>
  [...container.querySelectorAll('[data-slot="card"]')].map((card) => {
    const sidebar = card.querySelector('[data-slot="sidebar"]')!;
    return {
      name: sidebar.getAttribute('aria-label'),
      groups: [...sidebar.querySelectorAll('[data-slot="sidebar-group"]')].map((group) => ({
        label: text(group.querySelector('[data-slot="sidebar-group-label"]')),
        items: within(group as HTMLElement)
          .getAllByRole('button')
          .map((button) => [text(button), button.querySelector('svg')?.classList[1]]),
      })),
    };
  });

const activeItems = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.hasAttribute('data-active'))
    .map(text);

describe('SidebarNav', () => {
  it('draws two cards, each a sidebar of two labelled groups with a separator between them', async () => {
    const { container } = await render(SidebarNav);
    expect(drawn(container)).toEqual(
      SIDEBARS.map(({ name, groups }) => ({
        name,
        groups: groups.map(({ label, items }) => ({ label, items: items.map((item) => [...item]) })),
      })),
    );
    expect(screen.getAllByRole('button').map(text)).toEqual(TITLES);
    for (const card of container.querySelectorAll('[data-slot="card"]')) {
      expect([...card.querySelector('[data-slot="sidebar-content"]')!.children].map((child) => child.getAttribute('data-slot'))).toEqual([
        'sidebar-group',
        'separator',
        'sidebar-group',
      ]);
      expect(within(card as HTMLElement).getByRole('separator')).toHaveAttribute('data-orientation', 'horizontal');
    }
  });

  it('marks Dashboard and Billing as the active items, and no other', async () => {
    await render(SidebarNav);
    expect(activeItems()).toEqual(SIDEBARS.map((sidebar) => sidebar.active));
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('data-size', 'default');
      expect(button).not.toHaveAttribute('aria-disabled');
      expect(button).not.toHaveAttribute('aria-expanded');
    }
  });

  it('never collapses: no trigger, no rail, no sub-menu and no collapsed state', async () => {
    const { container } = await render(SidebarNav);
    expect(container.querySelector('[data-sidebar="trigger"], [data-sidebar="rail"], [data-sidebar="menu-sub"]')).toBeNull();
    expect(container.querySelector('[data-slot="sidebar-container"], [data-slot="sidebar-gap"]')).toBeNull();
    for (const sidebar of container.querySelectorAll('[data-slot="sidebar"]')) {
      expect(sidebar).not.toHaveAttribute('data-state');
      expect(sidebar).not.toHaveAttribute('data-collapsible');
    }
  });

  // A sidebar that never collapses offers an agent nothing to do, so it has no entry of its own.
  it('is agent-ready: eighteen buttons, each with a name of its own, and no sidebar entry', async () => {
    const { fixture } = await render(SidebarNav);
    const ready = await checkAgentReady(bridge, fixture, 'sidebar-nav');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([18, 18]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual(
      TITLES.map((title) => ['button', nameOf(title)]),
    );
    for (const [title, name] of Object.entries(NAMES)) {
      expect(screen.getByRole('button', { name })).toHaveTextContent(new RegExp(`^${title}$`));
    }
  });

  it.for(TITLES.map(nameOf))('lets an agent press %s by its name, and the active items stay', async (name) => {
    const { fixture } = await render(SidebarNav);
    const result = await act(fixture, { ref: name, action: 'press' });
    expect(result.ok, result.error?.message).toBe(true);
    expect(activeItems()).toEqual(['Dashboard', 'Billing']);
  });

  it('takes Tab through every button in reading order, and Enter and Space leave the page as it is', async () => {
    const user = userEvent.setup();
    await render(SidebarNav);
    const reached: (string | undefined)[] = [];
    for (const _ of TITLES) {
      await user.tab();
      reached.push(text(document.activeElement));
    }
    expect(reached).toEqual(TITLES);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Status' })).toHaveFocus();
    expect(activeItems()).toEqual(['Dashboard', 'Billing']);
    expect(screen.getAllByRole('button').map(text)).toEqual(TITLES);
  });

  it.for(SIDEBARS.map((sidebar) => sidebar.name))('refuses an agent that toggles %s, and keeps every button on the page', async (name) => {
    const { fixture, container } = await render(SidebarNav);
    const result = await act(fixture, { ref: name, action: 'toggle' });
    expect(result.ok).toBe(false);
    expect(result.error?.message).toContain(`No component "${name}" on the page`);
    expect(screen.getAllByRole('button').map(text)).toEqual(TITLES);
    expect(container.querySelector('[data-state="collapsed"], [data-collapsible]')).toBeNull();
  });
});
