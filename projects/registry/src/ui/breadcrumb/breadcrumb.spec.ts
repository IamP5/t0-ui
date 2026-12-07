import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './breadcrumb';

const imports = [
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
];
const summaries = ['more', 'closed'];
const agent = createAgent();

const trail = `
  <nav t0Breadcrumb>
    <ol t0BreadcrumbList>
      <li t0BreadcrumbItem><a t0BreadcrumbLink href="#home" (action)="action($event.source)">Home</a></li>
      <li t0BreadcrumbSeparator data-testid="separator"></li>
      <li t0BreadcrumbItem><span t0BreadcrumbEllipsis data-testid="ellipsis"></span></li>
      <li t0BreadcrumbSeparator data-testid="slash">/</li>
      <li t0BreadcrumbItem><a t0BreadcrumbLink href="#components">Components</a></li>
      <li t0BreadcrumbSeparator></li>
      <li t0BreadcrumbItem><span t0BreadcrumbPage>Breadcrumb</span></li>
    </ol>
  </nav>`;

describe('Breadcrumb', () => {
  it('is a named navigation landmark that holds a list of the path', async () => {
    await render(trail, { imports, componentProperties: { action: vi.fn() } });
    const nav = screen.getByRole('navigation', { name: 'breadcrumb' });
    expect(nav).toHaveAttribute('data-slot', 'breadcrumb');
    expect(screen.getByRole('list')).toHaveAttribute('data-slot', 'breadcrumb-list');
    // The separators are hidden from assistive technology, so only the four path items are listed.
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it('keeps each link a link and marks the current page', async () => {
    await render(trail, { imports, componentProperties: { action: vi.fn() } });
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '#home');
    expect(screen.getByRole('link', { name: 'Components' })).toHaveAttribute('href', '#components');
    const page = screen.getByRole('link', { name: 'Breadcrumb', current: 'page' });
    expect(page).toHaveAttribute('aria-disabled', 'true');
    expect(page).toHaveAttribute('data-slot', 'breadcrumb-page');
    expect(page).not.toHaveAttribute('href');
  });

  it('draws a chevron in an empty separator and the content of a filled one', async () => {
    await render(trail, { imports, componentProperties: { action: vi.fn() } });
    const separator = screen.getByTestId('separator');
    expect(separator).toHaveAttribute('aria-hidden', 'true');
    expect(separator).toHaveAttribute('role', 'presentation');
    expect(separator.querySelector('svg')).toHaveClass('lucide-chevron-right');
    const slash = screen.getByTestId('slash');
    expect(slash).toHaveTextContent('/');
    expect(slash.querySelector('svg')).toBeNull();
  });

  it('hides the ellipsis from assistive technology', async () => {
    await render(trail, { imports, componentProperties: { action: vi.fn() } });
    const ellipsis = screen.getByTestId('ellipsis');
    expect(ellipsis).toHaveAttribute('aria-hidden', 'true');
    expect(ellipsis).toHaveAttribute('role', 'presentation');
    expect(ellipsis.querySelector('svg')).toHaveClass('lucide-ellipsis');
  });

  it('takes a disabled link out of the tab order', async () => {
    await render(`<a t0BreadcrumbLink disabled href="#docs">Docs</a>`, { imports });
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).toHaveAttribute('tabindex', '-1');
  });

  it('lets a user class win', async () => {
    await render(`<ol t0BreadcrumbList class="gap-4 text-base">Path</ol>`, { imports });
    const list = screen.getByRole('list');
    expect(list).toHaveClass('gap-4', 'text-base', 'text-muted-foreground');
    expect(list).not.toHaveClass('gap-1.5');
    expect(list).not.toHaveClass('text-sm');
  });

  it('lets an agent find every link by name and follow one', async () => {
    location.hash = '';
    const action = vi.fn();
    await render(trail, { imports, componentProperties: { action } });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => entry.label)).toEqual(['Home', 'Components']);

    const result = await agent.act({ steps: [{ ref: 'Home', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(location.hash).toBe('#home');
    expect(action).toHaveBeenCalledWith('agent');
  });

  it('does not offer the current page to an agent as something to press', async () => {
    await render(trail, { imports, componentProperties: { action: vi.fn() } });
    expect(agent.snapshot().map((entry) => entry.label)).not.toContain('Breadcrumb');
    const result = await agent.act({ steps: [{ ref: 'Breadcrumb', action: 'press' }] });
    expect(result.ok).toBe(false);
  });
});
