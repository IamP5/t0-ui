import { render } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../testing/agent';
import { LoadingCard } from './loading-card';

const bridge = probeBridge();

describe('LoadingCard', () => {
  it('draws seven sized placeholders in a card that says it is loading, and no text or control', async () => {
    const { container } = await render(LoadingCard);
    expect(container.querySelector('[data-slot="card"]')).toHaveAttribute('aria-busy', 'true');
    const header = [...container.querySelectorAll('[data-slot="card-header"] [data-slot="skeleton"]')];
    expect(header.map((skeleton) => skeleton.getAttribute('class'))).toEqual([
      expect.stringContaining('h-5 w-32'),
      expect.stringContaining('h-4 w-48'),
    ]);
    const content = [...container.querySelectorAll('[data-slot="card-content"] [data-slot="skeleton"]')];
    expect(content).toHaveLength(6);
    expect(content[0]).toHaveClass('h-32', 'w-full', 'rounded-lg');
    expect(content.slice(1, 4).map((skeleton) => [...skeleton.classList].find((name) => name.startsWith('w-')))).toEqual([
      'w-full',
      'w-3/4',
      'w-1/2',
    ]);
    for (const button of content.slice(4)) expect(button).toHaveClass('h-9', 'flex-1', 'rounded-md');
    expect(container.textContent?.trim()).toBe('');
    expect(container.querySelectorAll('button, a, input, select, textarea, [tabindex]')).toHaveLength(0);
  });

  it('is agent-ready, with nothing for an agent to use', async () => {
    const { fixture } = await render(LoadingCard);
    const ready = await checkAgentReady(bridge, fixture, 'loading-card');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes, ready.natives, ready.claimed]).toEqual([0, 0, 0, 0]);
  });
});
