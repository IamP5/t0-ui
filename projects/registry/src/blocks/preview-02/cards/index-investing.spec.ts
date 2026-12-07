import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { IndexInvesting } from './index-investing';

const bridge = probeBridge();

describe('IndexInvesting', () => {
  it('shows the title, the subtitle and the paragraph that opens with the "Over time" link', async () => {
    const { container } = await render(IndexInvesting);
    expect(screen.getByText('Dollar-Cost Averaging')).toBeVisible();
    expect(screen.getByText('A strategy for building wealth over time.')).toBeVisible();
    const link = screen.getByRole('link', { name: 'Over time' });
    expect(link).toHaveAttribute('href', '#');
    expect(link).toHaveClass('underline', 'underline-offset-4', 'hover:text-primary');
    const paragraph = container.querySelector('[data-slot="card-content"] [data-slot="card-description"]');
    expect(paragraph?.firstElementChild).toBe(link);
    expect(paragraph).toHaveTextContent(
      'Over time, this smooths out the average cost of your investments. When prices drop, your fixed amount buys ' +
        'more shares. When prices rise, you buy fewer. The result is a lower average cost per share compared to ' +
        'lump-sum investing during volatile periods.',
      { normalizeWhitespace: true },
    );
    expect(paragraph).toHaveClass('mt-3', 'text-sm', 'leading-relaxed');
  });

  it('is agent-ready, with the link as the one control', async () => {
    const { fixture } = await render(IndexInvesting);
    const ready = await checkAgentReady(bridge, fixture, 'index-investing');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Over time'],
    ]);
  });

  it('lets an agent follow the link by its text', async () => {
    await render(IndexInvesting);
    const result = await bridge.agent.act({ steps: [{ ref: 'Over time', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
