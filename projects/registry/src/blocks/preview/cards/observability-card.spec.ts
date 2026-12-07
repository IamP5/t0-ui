import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { ObservabilityCard } from './observability-card';

const bridge = probeBridge();

describe('ObservabilityCard', () => {
  it('shows the credited photo, the notice, the query button and the warning badge', async () => {
    await render(ObservabilityCard);
    const photo = screen.getByRole('img', { name: 'Photo by mymind on Unsplash' });
    expect(photo).toHaveAttribute('title', 'Photo by mymind on Unsplash');
    expect(photo.getAttribute('src')).toMatch(/^https:\/\/images\.unsplash\.com\/photo-1604076850742-4c7221f3101b\?/);
    expect(screen.getByText('Observability Plus is replacing Monitoring')).toBeVisible();
    expect(
      screen.getByText(
        'Switch to the improved way to explore your data, with natural language. Monitoring will no longer be available on the Pro plan in November, 2025',
      ),
    ).toBeVisible();
    const button = screen.getByRole('button', { name: 'Create Query' });
    expect(button.querySelector('svg[data-icon="inline-end"]')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Warning')).toHaveAttribute('data-slot', 'badge');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(ObservabilityCard);
    const ready = await checkAgentReady(bridge, fixture, 'observability-card');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => entry.label)).toEqual(['Create Query']);
  });

  it('lets an agent press the query button by its text', async () => {
    await render(ObservabilityCard);
    const result = await bridge.agent.act({ steps: [{ ref: 'Create Query', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
