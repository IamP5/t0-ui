import { render, screen } from '@testing-library/angular';
import { Badge } from './badge';

describe('Badge', () => {
  it('renders with its data-slot and the default variant', async () => {
    await render(`<span t0Badge>New</span>`, { imports: [Badge] });
    const badge = screen.getByText('New');
    expect(badge).toHaveAttribute('data-slot', 'badge');
    expect(badge).toHaveAttribute('data-variant', 'default');
    expect(badge).toHaveClass('bg-primary');
  });

  it('sets each variant hook, and keeps a link a link', async () => {
    await render(
      `<span t0Badge variant="destructive">Failed</span>
       <a t0Badge variant="outline" href="/changelog">v2</a>`,
      { imports: [Badge] },
    );
    expect(screen.getByText('Failed')).toHaveAttribute('data-variant', 'destructive');
    expect(screen.getByText('Failed')).toHaveClass('bg-destructive/10');
    expect(screen.getByRole('link', { name: 'v2' })).toHaveAttribute('data-variant', 'outline');
  });

  it('lets a user class win', async () => {
    await render(`<span t0Badge class="bg-emerald-600 px-3">Live</span>`, { imports: [Badge] });
    const badge = screen.getByText('Live');
    expect(badge).toHaveClass('bg-emerald-600', 'px-3');
    expect(badge).not.toHaveClass('bg-primary');
    expect(badge).not.toHaveClass('px-2');
  });
});
