// The registry test setup stubs the popover and layout APIs that jsdom lacks. Where the account
// lists open is not covered here. The file's one bridge allows every step outside its probes, so
// the question a person is asked is asserted as the entry's `confirm` text.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { TransferFunds } from './transfer-funds';

const bridge = probeBridge();

const amount = () => screen.getByRole('textbox', { name: 'Amount to Transfer' });
const from = () => screen.getByRole('combobox', { name: 'From Account' });
const to = () => screen.getByRole('combobox', { name: 'To Account' });
const confirmText = () => agentEntries(bridge.agent).find((entry) => entry.label === 'Confirm Transfer')?.['confirm'];

describe('TransferFunds', () => {
  it('shows the header, the close button, the amount, both accounts, the summary and the confirm button', async () => {
    const { container } = await render(TransferFunds);
    expect(screen.getByText('Transfer Funds')).toBeVisible();
    expect(screen.getByText('Move money between your connected accounts.')).toBeVisible();
    const close = screen.getByRole('button', { name: 'Close transfer funds' });
    expect([close.getAttribute('data-variant'), close.getAttribute('data-size')]).toEqual(['ghost', 'icon-sm']);
    expect(close.querySelector('svg.lucide-x')).toHaveAttribute('aria-hidden', 'true');

    expect(amount()).toHaveValue('1,200.00');
    expect(amount().closest('[data-slot="input-group"]')).toHaveTextContent(/^\$$/);
    expect(from()).toHaveTextContent('Main Checking (··8402) — $12,450.00');
    expect(to()).toHaveTextContent('High Yield Savings (··1192) — $42,100.00');

    const summary = container.querySelector('[data-slot="item"] [data-slot="item-content"]')!;
    const rows = [...summary.children]
      .filter((row) => row.getAttribute('data-slot') !== 'separator')
      .map((row) => [...row.children].map((cell) => cell.textContent?.trim()));
    expect(rows).toEqual([
      ['Estimated arrival', 'Today, Apr 14'],
      ['Transaction fee', '$0.00'],
      ['Total amount', '$1,200.00'],
    ]);
    expect(summary.querySelectorAll('[data-slot="separator"]')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Confirm Transfer' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready, and confirming the transfer asks a person with the amount and both accounts', async () => {
    const { fixture } = await render(TransferFunds);
    const ready = await checkAgentReady(bridge, fixture, 'transfer-funds');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([5, 12]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['value'], entry['confirm']])).toEqual([
      ['button', 'Close transfer funds', undefined, undefined],
      ['input', 'Amount to Transfer', '1,200.00', undefined],
      ['select', 'From Account', 'checking', undefined],
      ['select', 'To Account', 'savings', undefined],
      [
        'button',
        'Confirm Transfer',
        undefined,
        'Transfers $1,200.00 from Main Checking (··8402) to High Yield Savings (··1192)',
      ],
    ]);
  });

  it('takes an amount from an agent, and the confirm question follows it', async () => {
    await render(TransferFunds);
    const result = await bridge.agent.act({ steps: [{ ref: 'Amount to Transfer', action: 'setValue', args: ['950.00'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(amount()).toHaveValue('950.00');
    expect(confirmText()).toBe('Transfers $950.00 from Main Checking (··8402) to High Yield Savings (··1192)');
  });

  it('takes an amount from the keyboard, and the confirm question follows it', async () => {
    await render(TransferFunds);
    await userEvent.clear(amount());
    await userEvent.type(amount(), '75.50');
    expect(amount()).toHaveValue('75.50');
    expect(confirmText()).toBe('Transfers $75.50 from Main Checking (··8402) to High Yield Savings (··1192)');
  });

  it('takes a from account that an agent picks by its text, and the confirm question names it', async () => {
    await render(TransferFunds);
    const result = await bridge.agent.act({
      steps: [{ ref: 'From Account', action: 'setValue', args: ['Business (··7731) — $8,920.00'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(from()).toHaveTextContent('Business (··7731) — $8,920.00');
    expect(confirmText()).toBe('Transfers $1,200.00 from Business (··7731) to High Yield Savings (··1192)');
  });

  it('offers both to accounts when a person opens the list, and the confirm question names the one clicked', async () => {
    await render(TransferFunds);
    await userEvent.click(to());
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent?.trim())).toEqual([
      'High Yield Savings (··1192) — $42,100.00',
      'Investment (··3349) — $18,200.00',
    ]);
    await userEvent.click(options[1]!);
    expect(to()).toHaveTextContent('Investment (··3349) — $18,200.00');
    expect(from()).toHaveTextContent('Main Checking (··8402) — $12,450.00');
    expect(confirmText()).toBe('Transfers $1,200.00 from Main Checking (··8402) to Investment (··3349)');
  });

  it('offers both from accounts when a person opens the list', async () => {
    await render(TransferFunds);
    await userEvent.click(from());
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent?.trim())).toEqual([
      'Main Checking (··8402) — $12,450.00',
      'Business (··7731) — $8,920.00',
    ]);
    await userEvent.click(options[1]!);
    expect(from()).toHaveTextContent('Business (··7731) — $8,920.00');
  });

  it.for(['Close transfer funds', 'Confirm Transfer'])('lets an agent press %s by its name once allowed', async (label) => {
    await render(TransferFunds);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(amount()).toHaveValue('1,200.00');
  });
});
