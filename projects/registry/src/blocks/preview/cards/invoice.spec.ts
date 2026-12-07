import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { Invoice } from './invoice';

const bridge = probeBridge();

describe('Invoice', () => {
  it('shows the header, each line with its rate and amount, and the computed totals', async () => {
    await render(Invoice);
    expect(screen.getByText('Invoice #INV-2847')).toBeVisible();
    expect(screen.getByText('Due March 30, 2026')).toBeVisible();
    expect(screen.getByText('Pending')).toHaveAttribute('data-variant', 'secondary');
    const table = screen.getByRole('table', { name: 'Invoice #INV-2847' });
    const rows = [...table.querySelectorAll('tr')].map((row) =>
      [...row.children].map((cell) => cell.textContent?.trim()),
    );
    expect(rows).toEqual([
      ['Item', 'Qty', 'Rate', 'Amount'],
      ['Design System License', '1', '$499.00', '$499.00'],
      ['Priority Support', '12', '$99.00', '$1,188.00'],
      ['Custom Components', '3', '$250.00', '$750.00'],
      ['Subtotal', '$2,437.00'],
      ['Tax', '$0.00'],
      ['Total Due', '$2,437.00'],
    ]);
    expect(screen.getByRole('cell', { name: 'Total Due' })).toHaveAttribute('colspan', '3');
    expect(screen.getByRole('button', { name: 'Download PDF' })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Pay Now' })).toHaveAttribute('data-size', 'sm');
  });

  it('is agent-ready, and paying asks a person first with the total', async () => {
    const { fixture } = await render(Invoice);
    const ready = await checkAgentReady(bridge, fixture, 'invoice');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([2, 2]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.label, entry['confirm']])).toEqual([
      ['Download PDF', undefined],
      ['Pay Now', 'Pays $2,437.00 for invoice #INV-2847'],
    ]);
  });

  it.for(['Download PDF', 'Pay Now'])('lets an agent press %s by its text', async (label) => {
    await render(Invoice);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
