import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { FrontDoor } from './front-door';

const bridge = probeBridge();

describe('FrontDoor', () => {
  it('shows the lock, its locked state with a lock icon, and the live feed badge', async () => {
    const { container } = await render(FrontDoor);
    expect(screen.getByText('Front Door')).toHaveAttribute('data-slot', 'card-title');
    expect(screen.getByText('Smart Lock Pro')).toHaveAttribute('data-slot', 'card-description');
    const action = container.querySelector('[data-slot="card-action"]')!;
    expect(action).toHaveTextContent('Locked');
    const icon = action.querySelector('svg')!;
    expect(icon).toHaveClass('lucide-lock', 'size-4');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    const live = container.querySelector('[data-slot="badge"]')!;
    expect([live.textContent?.trim(), live.getAttribute('data-variant')]).toEqual(['Live', 'destructive']);
    expect(live).toHaveClass('absolute', 'top-2', 'right-2');
    expect(live.parentElement).toHaveClass('aspect-video', 'bg-muted');
  });

  it('is agent-ready, with no control to name', async () => {
    const { fixture } = await render(FrontDoor);
    const ready = await checkAgentReady(bridge, fixture, 'front-door');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes, ready.natives, ready.claimed]).toEqual([0, 0, 0, 0]);
    expect(agentEntries(bridge.agent)).toEqual([]);
  });
});
