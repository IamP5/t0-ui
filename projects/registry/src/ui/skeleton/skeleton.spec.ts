import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Skeleton } from './skeleton';

const imports = [Skeleton];
const agent = createAgent();

describe('Skeleton', () => {
  it('draws a pulsing muted block marked with its data-slot', async () => {
    await render(`<div t0Skeleton data-testid="block"></div>`, { imports });
    const block = screen.getByTestId('block');
    expect(block).toHaveAttribute('data-slot', 'skeleton');
    expect(block).toHaveClass('motion-pulse', 'rounded-md', 'bg-muted');
  });

  it('takes its size from the user class and lets a user class win', async () => {
    await render(`<div t0Skeleton class="size-12 rounded-full bg-primary" data-testid="block"></div>`, {
      imports,
    });
    const block = screen.getByTestId('block');
    expect(block).toHaveClass('size-12', 'rounded-full', 'bg-primary', 'motion-pulse');
    expect(block).not.toHaveClass('rounded-md');
    expect(block).not.toHaveClass('bg-muted');
  });

  it('sweeps a band over the block in place of the pulse with the shimmer variant', async () => {
    const { rerender } = await render(`<div t0Skeleton [variant]="variant" class="h-4" data-testid="block"></div>`, {
      imports,
      componentProperties: { variant: 'shimmer' },
    });
    const block = screen.getByTestId('block');
    expect(block).toHaveAttribute('data-variant', 'shimmer');
    expect(block).toHaveClass('shimmer', 'bg-clip-border', 'rounded-md', 'bg-muted', 'h-4');
    expect(block).not.toHaveClass('motion-pulse');
    await rerender({ componentProperties: { variant: 'pulse' } });
    expect(block).toHaveAttribute('data-variant', 'pulse');
    expect(block).toHaveClass('motion-pulse');
    expect(block).not.toHaveClass('shimmer');
  });

  it('adds no role and no name, so the region around it says what is loading', async () => {
    await render(
      `<div role="status" aria-busy="true" aria-label="Loading profile"><div t0Skeleton data-testid="block"></div></div>`,
      { imports },
    );
    const block = screen.getByTestId('block');
    expect(block).not.toHaveAttribute('role');
    expect(block).not.toHaveAttribute('aria-label');
    expect(screen.getByRole('status', { name: 'Loading profile' })).toContainElement(block);
  });

  it('gives an agent nothing to act on', async () => {
    await render(`<div t0Skeleton class="h-4 w-48"></div>`, { imports });
    expect(agent.snapshot().filter((entry) => !entry.offPage)).toEqual([]);
  });
});
