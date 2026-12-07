import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { EmptyExploreCatalog } from './empty-explore-catalog';

const bridge = probeBridge();

describe('EmptyExploreCatalog', () => {
  it('shows an audio lines icon tile, the title, the description and the catalog button', async () => {
    const { container } = await render(EmptyExploreCatalog);
    const media = container.querySelector('[data-slot="empty-icon"]');
    expect(media).toHaveAttribute('data-variant', 'icon');
    expect(media?.querySelector('svg')).toHaveClass('lucide-audio-lines');
    expect(container.querySelector('[data-slot="empty"]')).toHaveClass('p-4');
    expect(screen.getByText('Explore Catalog')).toBeVisible();
    expect(screen.getByText('Check your ISRC codes, metadata, and visual assets before going live.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'View Catalog' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(EmptyExploreCatalog);
    const ready = await checkAgentReady(bridge, fixture, 'empty-explore-catalog');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'View Catalog'],
    ]);
  });

  it('lets an agent press the catalog button by its text', async () => {
    await render(EmptyExploreCatalog);
    const result = await bridge.agent.act({ steps: [{ ref: 'View Catalog', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
