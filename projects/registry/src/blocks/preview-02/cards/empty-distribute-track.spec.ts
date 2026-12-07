import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { EmptyDistributeTrack } from './empty-distribute-track';

const bridge = probeBridge();

describe('EmptyDistributeTrack', () => {
  it('shows a plus icon tile, the title, the description and the release button', async () => {
    const { container } = await render(EmptyDistributeTrack);
    const media = container.querySelector('[data-slot="empty-icon"]');
    expect(media).toHaveAttribute('data-variant', 'icon');
    expect(media?.querySelector('svg')).toHaveClass('lucide-plus');
    expect(container.querySelector('[data-slot="empty"]')).toHaveClass('p-4');
    expect(screen.getByText('Distribute Track')).toBeVisible();
    expect(
      screen.getByText('Upload your first master to start reaching listeners on Spotify, Apple Music, and more.'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Create Release' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(EmptyDistributeTrack);
    const ready = await checkAgentReady(bridge, fixture, 'empty-distribute-track');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Create Release'],
    ]);
  });

  it('lets an agent press the release button by its text', async () => {
    await render(EmptyDistributeTrack);
    const result = await bridge.agent.act({ steps: [{ ref: 'Create Release', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
