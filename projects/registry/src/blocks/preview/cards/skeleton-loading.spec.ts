import { render } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../testing/agent';
import { SkeletonLoading } from './skeleton-loading';

const bridge = probeBridge();

describe('SkeletonLoading', () => {
  it('draws eight placeholders in a card that says it is loading, and no control', async () => {
    const { container } = await render(SkeletonLoading);
    expect(container.querySelector('[data-slot="card"]')).toHaveAttribute('aria-busy', 'true');
    const skeletons = [...container.querySelectorAll('[data-slot="skeleton"]')];
    expect(skeletons).toHaveLength(8);
    expect(skeletons[0]).toHaveClass('size-10', 'rounded-full');
    expect(container.textContent?.trim()).toBe('');
    expect(container.querySelectorAll('button, a, input, select, textarea, [tabindex]')).toHaveLength(0);
  });

  it('is agent-ready, with nothing for an agent to use', async () => {
    const { fixture } = await render(SkeletonLoading);
    const ready = await checkAgentReady(bridge, fixture, 'skeleton-loading');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes, ready.natives, ready.claimed]).toEqual([0, 0, 0, 0]);
  });
});
