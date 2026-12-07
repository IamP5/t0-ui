import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { SavingsTargets } from './savings-targets';

const bridge = probeBridge();

const TARGETS = [
  ['Retirement', '$420,000', '65', '65% achieved', '$273,000'],
  ['Real Estate', '$85,000', '32', '32% achieved', '$27,200'],
] as const;

const MARKET = 'Places a market order to buy $1,000.00 of the investment';

describe('SavingsTargets', () => {
  it('shows both targets with their goal, progress and saved amount, and the year note', async () => {
    await render(SavingsTargets);
    expect(screen.getByText('Savings Targets')).toBeVisible();
    expect(screen.getByText('Active milestones for 2024')).toBeVisible();
    expect(screen.getByRole('button', { name: 'New Goal' })).toHaveAttribute('data-size', 'sm');
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    TARGETS.forEach(([name, goal, value, achieved, saved], index) => {
      const item = within(items[index]!);
      expect(item.getByText(name)).toHaveClass('uppercase');
      expect(item.getByText(goal)).toBeVisible();
      expect(item.getByRole('progressbar', { name })).toHaveAttribute('aria-valuenow', value);
      expect(item.getByText(achieved)).toBeVisible();
      expect(item.getByText(saved)).toBeVisible();
    });
    expect(screen.getByText('You have not met your targets for this year.')).toBeVisible();
  });

  it('shows the buy form with its defaults, the estimate, and a review button that asks a person first', async () => {
    await render(SavingsTargets);
    expect(screen.getByText('Buy Investment')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Amount to Invest' })).toHaveValue('1,000.00');
    expect(screen.getByText('$')).toBeVisible();
    const type = screen.getByRole('combobox', { name: 'Order Type' });
    expect(type).toHaveValue('market');
    expect(type).toHaveAccessibleDescription('Market orders execute at the current price.');
    expect(
      within(type)
        .getAllByRole<HTMLOptionElement>('option')
        .map((option) => [option.value, option.text]),
    ).toEqual([
      ['market', 'Market Order'],
      ['limit', 'Limit Order'],
      ['stop', 'Stop Order'],
    ]);
    expect(screen.getByText('Estimated Shares').nextElementSibling).toHaveTextContent('1.95');
    expect(screen.getByText('Buying Power').nextElementSibling).toHaveTextContent('$12,450.00');
    expect(screen.getByRole('button', { name: 'Review Order' })).toHaveAttribute('data-agent-confirm', MARKET);
    expect(screen.getByText('Trades are typically executed within minutes during market hours.')).toBeVisible();
  });

  it('is agent-ready, and reviewing the order asks a person first', async () => {
    const { fixture } = await render(SavingsTargets);
    const ready = await checkAgentReady(bridge, fixture, 'savings-targets');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 5]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['confirm']])).toEqual([
      ['button', 'New Goal', undefined],
      ['progress', 'Retirement', undefined],
      ['progress', 'Real Estate', undefined],
      ['input', 'Amount to Invest', undefined],
      ['native-select', 'Order Type', undefined],
      ['button', 'Review Order', MARKET],
    ]);
  });

  it('takes an amount and an order type from an agent, and the question to the person names both', async () => {
    const { fixture } = await render(SavingsTargets);
    const result = await bridge.agent.act({
      steps: [
        { ref: 'Amount to Invest', action: 'setValue', args: ['2,500.00'] },
        { ref: 'Order Type', action: 'setValue', args: ['Limit Order'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    fixture.detectChanges();
    expect(screen.getByRole('textbox', { name: 'Amount to Invest' })).toHaveValue('2,500.00');
    expect(screen.getByRole('combobox', { name: 'Order Type' })).toHaveValue('limit');
    expect(screen.getByRole('button', { name: 'Review Order' })).toHaveAttribute(
      'data-agent-confirm',
      'Places a limit order to buy $2,500.00 of the investment',
    );
  });

  it('takes an amount that a person types and an order type that a person picks', async () => {
    const { fixture } = await render(SavingsTargets);
    const amount = screen.getByRole('textbox', { name: 'Amount to Invest' });
    await userEvent.clear(amount);
    await userEvent.type(amount, '50.00');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Order Type' }), 'Stop Order');
    fixture.detectChanges();
    expect(amount).toHaveValue('50.00');
    expect(screen.getByRole('combobox', { name: 'Order Type' })).toHaveValue('stop');
    expect(screen.getByRole('button', { name: 'Review Order' })).toHaveAttribute(
      'data-agent-confirm',
      'Places a stop order to buy $50.00 of the investment',
    );
  });

  it.for(['New Goal', 'Review Order'])('lets an agent press %s by its text', async (name) => {
    await render(SavingsTargets);
    const result = await bridge.agent.act({ steps: [{ ref: name, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
