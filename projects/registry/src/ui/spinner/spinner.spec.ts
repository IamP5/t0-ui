import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Spinner } from './spinner';

const imports = [Spinner];
const agent = createAgent();

describe('Spinner', () => {
  it('is a status named "Loading" once the app gives it the role', async () => {
    await render(`<svg t0Spinner role="status" />`, { imports });
    const spinner = screen.getByRole('status', { name: 'Loading' });
    expect(spinner).toHaveAttribute('data-slot', 'spinner');
    expect(spinner).toHaveAttribute('aria-hidden', 'false');
    expect(spinner).toHaveClass('size-4', 'animate-spin');
  });

  it('sets no role of its own and stays named "Loading"', async () => {
    await render(`<svg t0Spinner data-testid="spinner" />`, { imports });
    const spinner = screen.getByTestId('spinner');
    expect(spinner).not.toHaveAttribute('role');
    expect(spinner).toHaveAttribute('aria-label', 'Loading');
    expect(spinner).toHaveAttribute('aria-hidden', 'false');
  });

  it('draws the icon inside the element it sits on', async () => {
    await render(`<svg t0Spinner role="status" />`, { imports });
    const spinner = screen.getByRole('status');
    expect(spinner.tagName).toBe('svg');
    expect(spinner).toHaveAttribute('viewBox', '0 0 24 24');
    expect(spinner.querySelectorAll('path')).toHaveLength(1);
  });

  it('takes the name the app gives it', async () => {
    await render(`<svg t0Spinner role="status" aria-label="Saving your changes" />`, { imports });
    expect(screen.getByRole('status', { name: 'Saving your changes' })).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Loading' })).not.toBeInTheDocument();
  });

  it('leaves the accessibility tree when the text next to it already says what is loading', async () => {
    await render(`<span>Saving <svg t0Spinner role="status" aria-hidden="true" data-testid="spinner" /></span>`, {
      imports,
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByTestId('spinner')).toHaveAttribute('aria-hidden', 'true');
  });

  it('lets a user class win and keeps turning', async () => {
    await render(`<svg t0Spinner role="status" class="size-8 text-muted-foreground" />`, { imports });
    const spinner = screen.getByRole('status');
    expect(spinner).toHaveClass('size-8', 'text-muted-foreground', 'animate-spin');
    expect(spinner).not.toHaveClass('size-4');
  });

  it('is not a control, so an agent sees nothing to operate', async () => {
    await render(`<svg t0Spinner role="status" />`, { imports });
    expect(agent.snapshot().filter((entry) => !entry.offPage)).toEqual([]);
  });
});
