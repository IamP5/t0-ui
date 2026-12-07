import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { EmptyConnectBank } from './empty-connect-bank';

const bridge = probeBridge();

describe('EmptyConnectBank', () => {
  it('shows a credit card icon tile, the title, the description and the payout button', async () => {
    const { container } = await render(EmptyConnectBank);
    const media = container.querySelector('[data-slot="empty-icon"]');
    expect(media).toHaveAttribute('data-variant', 'icon');
    expect(media?.querySelector('svg')).toHaveClass('lucide-credit-card');
    expect(container.querySelector('[data-slot="empty"]')).toHaveClass('p-4');
    expect(screen.getByText('Connect Bank')).toBeVisible();
    expect(
      screen.getByText('Link your payout method to receive monthly royalty distributions automatically.'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Set Up Payouts' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(EmptyConnectBank);
    const ready = await checkAgentReady(bridge, fixture, 'empty-connect-bank');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Set Up Payouts'],
    ]);
  });

  it('lets an agent press the payout button by its text', async () => {
    await render(EmptyConnectBank);
    const result = await bridge.agent.act({ steps: [{ ref: 'Set Up Payouts', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
