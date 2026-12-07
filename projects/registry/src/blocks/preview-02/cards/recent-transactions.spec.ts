import type { ComponentFixture } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { RecentTransactions } from './recent-transactions';

// jsdom has no layout and no top layer: where each row menu opens is not covered.
const bridge = probeBridge();

async function act(fixture: ComponentFixture<unknown>, ...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  fixture.detectChanges();
  await fixture.whenStable();
  return result;
}

const TRANSACTIONS = [
  ['Blue Bottle Coffee', 'Food & Drink', 'Today, 10:24 AM', '-$6.50', 'lucide-coffee'],
  ['Whole Foods Market', 'Groceries', 'Yesterday', '-$142.30', 'lucide-shopping-cart'],
  ['Stripe Payout', 'Income', 'Oct 12', '+$4,200.00', 'lucide-wallet'],
  ['Uber Technologies', 'Transport', 'Oct 11', '-$24.10', 'lucide-car'],
  ['Netflix Subscription', 'Entertainment', 'Oct 10', '-$19.99', 'lucide-tv'],
] as const;

const NAMES = TRANSACTIONS.map(([name]) => name);
const MENU_ITEMS = ['View details', 'Add note', 'Categorize', 'Dispute'];

describe('RecentTransactions', () => {
  it('shows the header and five rows, each with its icon, name, category, date and amount', async () => {
    await render(RecentTransactions);
    expect(screen.getByText('Recent Transactions', { selector: '[data-slot="card-title"]' })).toBeVisible();
    expect(screen.getByText('Your latest account activity.')).toBeVisible();
    const viewAll = screen.getByRole('button', { name: 'View All' });
    expect([viewAll.getAttribute('data-variant'), viewAll.getAttribute('data-size')]).toEqual(['outline', 'sm']);
    const table = screen.getByRole('table', { name: 'Recent Transactions' });
    expect(table.parentElement).toHaveAttribute('data-slot', 'table-container');
    const rows = within(table).getAllByRole('row');
    expect(
      rows.map((row) => {
        const [icon, who, date, amount] = [...row.children];
        return [
          ...[...who!.querySelectorAll('span')].map((span) => span.textContent?.trim()),
          date!.textContent?.trim(),
          amount!.textContent?.trim(),
          icon!.querySelector('svg')?.classList[1],
        ];
      }),
    ).toEqual(TRANSACTIONS);
    expect(rows.map((row) => row.children[3]!.querySelector('span')!.classList.contains('text-emerald-500'))).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
    expect(
      NAMES.map((name) => {
        const trigger = screen.getByRole('button', { name: `Actions for ${name}` });
        return [trigger.getAttribute('data-variant'), trigger.getAttribute('data-size'), trigger.getAttribute('aria-haspopup')];
      }),
    ).toEqual(NAMES.map(() => ['ghost', 'icon-sm', 'menu']));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('is agent-ready: View All and one menu per row, each named for its row', async () => {
    const { fixture } = await render(RecentTransactions);
    const ready = await checkAgentReady(bridge, fixture, 'recent-transactions');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 11]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'View All'],
      ...NAMES.map((name) => ['menu', `Actions for ${name}`]),
    ]);
  });

  it('lets an agent press View All', async () => {
    const { fixture } = await render(RecentTransactions);
    const result = await act(fixture, { ref: 'View All', action: 'press' });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it.for(TRANSACTIONS.map(([name, , , amount]) => ({ name, amount })))(
    'opens the menu of $name alone, with four items, and Dispute asks a person first',
    async ({ name, amount }) => {
      const { fixture } = await render(RecentTransactions);
      const result = await act(fixture, { ref: `Actions for ${name}`, action: 'setOpen', args: [true] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(
        NAMES.filter((other) => screen.getByRole('button', { name: `Actions for ${other}` }).ariaExpanded === 'true'),
      ).toEqual([name]);
      const menu = screen.getByRole('menu');
      expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual(MENU_ITEMS);
      expect(within(menu).getByRole('menuitem', { name: 'Dispute' })).toHaveAttribute(
        'data-agent-confirm',
        `Disputes the ${amount} transaction with ${name}`,
      );
      const ready = await checkAgentReady(bridge, fixture, `recent-transactions menu of ${name}`);
      expect(ready.failures).toEqual([]);
    },
  );

  it('opens a row menu from the keyboard and puts focus on View details', async () => {
    const { fixture } = await render(RecentTransactions);
    const trigger = screen.getByRole('button', { name: 'Actions for Stripe Payout' });
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByRole('menuitem', { name: 'View details' })).toHaveFocus();
  });

  it.for(MENU_ITEMS)('closes the Uber Technologies menu when an agent presses %s', async (item) => {
    const { fixture } = await render(RecentTransactions);
    const result = await act(fixture, { ref: 'Actions for Uber Technologies', action: 'press', args: [item] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('button', { name: 'Actions for Uber Technologies' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});
