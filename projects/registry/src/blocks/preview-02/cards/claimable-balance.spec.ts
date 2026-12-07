import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { ClaimableBalance } from './claimable-balance';

const bridge = probeBridge();

const rows = (container: Element) =>
  [...container.querySelectorAll('[data-slot="item-content"] > div:not([data-slot])')].map((row) =>
    [...row.querySelectorAll('span')].map((cell) => cell.textContent?.trim()),
  );

describe('ClaimableBalance', () => {
  it('shows the balance, the pending badge, the three amounts and the payout note', async () => {
    const { container } = await render(ClaimableBalance);
    expect(screen.getByText('Claimable Balance')).toHaveAttribute('data-slot', 'card-description');
    const title = container.querySelector('[data-slot="card-title"]');
    expect(title).toHaveTextContent('$0.00');
    expect(title).toHaveClass('text-5xl', 'tabular-nums');
    const badge = container.querySelector('[data-slot="badge"]')!;
    expect([badge.textContent?.trim(), badge.getAttribute('data-variant')]).toEqual(['Pending Setup', 'outline']);
    expect(badge.querySelector('span')).toHaveClass('size-2', 'rounded-full', 'bg-yellow-500');
    expect(container.querySelector('[data-slot="item"]')).toHaveAttribute('data-variant', 'muted');
    expect(rows(container)).toEqual([
      ['Net Royalties', '$0.00'],
      ['Processing Fee', '-$0.00'],
      ['Total Ready to Claim', '$0.00 USD'],
    ]);
    expect(container.querySelector('[data-slot="item-content"] > [data-slot="separator"]')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="card-footer"]')).toHaveTextContent(
      'Once your bank is connected, balances over $10.00 are automatically eligible for monthly distribution on the 15th of each month.',
    );
  });

  it('is agent-ready, with no control to name', async () => {
    const { fixture } = await render(ClaimableBalance);
    const ready = await checkAgentReady(bridge, fixture, 'claimable-balance');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes, ready.natives, ready.claimed]).toEqual([0, 0, 0, 0]);
    expect(agentEntries(bridge.agent)).toEqual([]);
  });
});
