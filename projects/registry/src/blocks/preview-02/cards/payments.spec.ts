import type { ComponentFixture } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { Payments } from './payments';

// jsdom has no layout and no top layer: where the account menu opens is not covered.
const bridge = probeBridge();

async function act(fixture: ComponentFixture<unknown>, ...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  fixture.detectChanges();
  await fixture.whenStable();
  return result;
}

const LINKS = [
  ['Change transfer limit', 'Adjust how much you can send from your balance.'],
  ['Scheduled transfers', 'Set up a transfer to send at a later date.'],
  ['Direct Debits', 'Set up and manage regular payments.'],
  ['Recurring card payments', 'Manage your repeated card transactions.'],
] as const;

const MENU_ITEMS = ['Profile', 'Statements', 'Documents'];

describe('Payments', () => {
  it('shows the breadcrumb to Payments and four muted links, each with its title and description', async () => {
    const { container } = await render(Payments);
    const nav = screen.getByRole('navigation', { name: 'breadcrumb' });
    expect(
      [...nav.querySelectorAll('li')].map((step) => step.getAttribute('data-slot') ?? step.textContent?.trim()),
    ).toEqual(['breadcrumb-item', 'breadcrumb-separator', 'breadcrumb-item', 'breadcrumb-separator', 'breadcrumb-item']);
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '#');
    const trigger = screen.getByRole('button', { name: 'Account options' });
    expect([trigger.getAttribute('data-variant'), trigger.getAttribute('data-size')]).toEqual(['ghost', 'icon-sm']);
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    const page = screen.getByRole('link', { name: 'Payments' });
    expect(page).toHaveAttribute('aria-current', 'page');
    expect(page).toHaveAttribute('aria-disabled', 'true');
    const group = container.querySelector('[data-slot="item-group"]')!;
    expect(group).toHaveAttribute('role', 'list');
    const links = [...group.querySelectorAll('a')];
    expect(
      links.map((link) => [
        link.querySelector('[data-slot="item-title"]')?.textContent?.trim(),
        link.querySelector('[data-slot="item-description"]')?.textContent?.trim(),
        link.getAttribute('href'),
        link.getAttribute('data-variant'),
        link.querySelector('[data-slot="item-media"]')?.getAttribute('data-variant'),
      ]),
    ).toEqual(LINKS.map(([title, description]) => [title, description, '#', 'muted', 'icon']));
    expect(links.map((link) => link.querySelector('[data-slot="item-media"] svg')?.classList[1])).toEqual([
      'lucide-gauge',
      'lucide-calendar',
      'lucide-repeat',
      'lucide-refresh-cw',
    ]);
    expect(links.map((link) => link.lastElementChild?.getAttribute('class'))).toEqual(
      LINKS.map(() => expect.stringContaining('lucide-chevron-right size-4 shrink-0 text-muted-foreground')),
    );
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('is agent-ready: Home, the account menu and the four links each have a name of their own', async () => {
    const { fixture } = await render(Payments);
    const ready = await checkAgentReady(bridge, fixture, 'payments');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 7]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Home'],
      ['menu', 'Account options'],
      ...LINKS.map(([title, description]) => ['button', `${title} ${description}`]),
    ]);
  });

  it.for(['Home', ...LINKS.map(([title]) => title)])('lets an agent follow %s by its text', async (label) => {
    const { fixture } = await render(Payments);
    const result = await act(fixture, { ref: label, action: 'press' });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('opens the account menu with its three items, and stays agent-ready', async () => {
    const { fixture } = await render(Payments);
    const result = await act(fixture, { ref: 'Account options', action: 'setOpen', args: [true] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('button', { name: 'Account options' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual(MENU_ITEMS);
    const ready = await checkAgentReady(bridge, fixture, 'payments menu');
    expect(ready.failures).toEqual([]);
  });

  it('opens the account menu from the keyboard and puts focus on Profile', async () => {
    const { fixture } = await render(Payments);
    const trigger = screen.getByRole('button', { name: 'Account options' });
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByRole('menuitem', { name: 'Profile' })).toHaveFocus();
  });

  it.for(MENU_ITEMS)('closes the account menu when an agent presses %s', async (item) => {
    const { fixture } = await render(Payments);
    const result = await act(fixture, { ref: 'Account options', action: 'press', args: [item] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('button', { name: 'Account options' })).toHaveAttribute('aria-expanded', 'false');
  });
});
