import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Badge, BadgeLink } from './badge';

const summaries = ['more', 'closed'];
const agent = createAgent();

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
       <a t0BadgeLink variant="outline" href="/changelog">v2</a>`,
      { imports: [Badge, BadgeLink] },
    );
    expect(screen.getByText('Failed')).toHaveAttribute('data-variant', 'destructive');
    expect(screen.getByText('Failed')).toHaveClass('bg-destructive/10');
    const link = screen.getByRole('link', { name: 'v2' });
    expect(link).toHaveAttribute('href', '/changelog');
    expect(link).toHaveAttribute('data-variant', 'outline');
    expect(link).toHaveClass('border-border', 'rounded-4xl');
  });

  it('takes a disabled link out of the tab order', async () => {
    await render(`<a t0BadgeLink disabled href="/changelog">v2</a>`, { imports: [BadgeLink] });
    const link = screen.getByRole('link', { name: 'v2' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).toHaveAttribute('tabindex', '-1');
  });

  it('lets a user class win', async () => {
    await render(`<span t0Badge class="bg-emerald-600 px-3">Live</span>`, { imports: [Badge] });
    const badge = screen.getByText('Live');
    expect(badge).toHaveClass('bg-emerald-600', 'px-3');
    expect(badge).not.toHaveClass('bg-primary');
    expect(badge).not.toHaveClass('px-2');
  });

  it('lets an agent find a linked badge and press it by name', async () => {
    location.hash = '';
    const action = vi.fn();
    await render(
      `<span t0Badge>Beta</span>
       <a t0BadgeLink href="#changelog" (action)="action($event.source)">Changelog</a>`,
      { imports: [Badge, BadgeLink], componentProperties: { action } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => entry.label)).toEqual(['Changelog']);

    const result = await agent.act({ steps: [{ ref: 'Changelog', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(location.hash).toBe('#changelog');
    expect(action).toHaveBeenCalledWith('agent');
  });
});
