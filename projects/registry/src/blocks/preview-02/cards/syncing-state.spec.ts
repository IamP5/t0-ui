import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { SyncingState } from './syncing-state';

const bridge = probeBridge();

describe('SyncingState', () => {
  it('shows a named spinner in the icon tile, the text and the outline cancel button', async () => {
    const { container } = await render(SyncingState);
    const spinner = screen.getByRole('status', { name: 'Loading' });
    expect(spinner.closest('[data-slot="empty-icon"]')).toHaveAttribute('data-variant', 'icon');
    expect(spinner.closest('[data-slot="empty-header"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="card-content"]')).toHaveClass('p-0');
    expect(screen.getByText('Syncing your accounts')).toBeVisible();
    expect(
      screen.getByText("We're pulling in your latest transactions. This usually takes a few seconds."),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Cancel syncing' })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Cancel syncing' })).toHaveTextContent(/^Cancel$/);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(SyncingState);
    const ready = await checkAgentReady(bridge, fixture, 'syncing-state');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([['button', 'Cancel syncing']]);
  });

  it('lets an agent press the cancel button by its text', async () => {
    await render(SyncingState);
    const result = await bridge.agent.act({ steps: [{ ref: 'Cancel syncing', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
