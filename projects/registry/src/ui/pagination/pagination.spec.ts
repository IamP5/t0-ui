import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationIndicator,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from './pagination';

const imports = [
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
  PaginationIndicator,
];
const summaries = ['more', 'closed'];
const agent = createAgent();

const pages = `
  <nav t0Pagination>
    <ul t0PaginationContent>
      <li t0PaginationItem><a t0PaginationPrevious href="#page-1" (action)="action($event.source)"></a></li>
      <li t0PaginationItem><a t0PaginationLink href="#page-1">1</a></li>
      <li t0PaginationItem><a t0PaginationLink href="#page-2" isActive>2</a></li>
      <li t0PaginationItem><a t0PaginationLink href="#page-3" (action)="action($event.source)">3</a></li>
      <li t0PaginationItem><span t0PaginationEllipsis data-testid="ellipsis"></span></li>
      <li t0PaginationItem><a t0PaginationNext href="#page-3"></a></li>
    </ul>
  </nav>`;

const mount = () => render(pages, { imports, componentProperties: { action: vi.fn() } });

describe('Pagination', () => {
  it('is a named navigation landmark that holds a list of the pages', async () => {
    await mount();
    const nav = screen.getByRole('navigation', { name: 'pagination' });
    expect(nav).toHaveAttribute('data-slot', 'pagination');
    expect(nav).not.toHaveAttribute('role');
    expect(screen.getByRole('list')).toHaveAttribute('data-slot', 'pagination-content');
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  it('keeps each page a link and marks the current one', async () => {
    await mount();
    expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('href', '#page-1');
    expect(screen.getByRole('link', { name: '1' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: '1' })).not.toHaveAttribute('data-active');
    const current = screen.getByRole('link', { name: '2', current: 'page' });
    expect(current).toHaveAttribute('data-active', 'true');
    expect(current).toHaveAttribute('data-variant', 'outline');
    expect(screen.getAllByRole('link', { current: 'page' })).toHaveLength(1);
  });

  it('names the steps and draws their text beside a chevron', async () => {
    await mount();
    const previous = screen.getByRole('link', { name: 'Go to previous page' });
    expect(previous).toHaveTextContent('Previous');
    expect(previous.firstElementChild).toHaveClass('lucide-chevron-left');
    expect(previous).toHaveAttribute('data-size', 'default');
    const next = screen.getByRole('link', { name: 'Go to next page' });
    expect(next).toHaveTextContent('Next');
    expect(next.lastElementChild).toHaveClass('lucide-chevron-right');
  });

  it('takes other text and another name for a step', async () => {
    await render(
      `<a t0PaginationPrevious href="#" text="Older" aria-label="Older posts"></a>
       <a t0PaginationNext href="#" text="Newer"></a>`,
      { imports },
    );
    expect(screen.getByRole('link', { name: 'Older posts' })).toHaveTextContent('Older');
    expect(screen.getByRole('link', { name: 'Go to next page' })).toHaveTextContent('Newer');
  });

  it('hides the ellipsis from assistive technology', async () => {
    await mount();
    const ellipsis = screen.getByTestId('ellipsis');
    expect(ellipsis).toHaveAttribute('aria-hidden', 'true');
    expect(ellipsis.querySelector('svg')).toHaveClass('lucide-ellipsis');
    expect(ellipsis).toHaveTextContent('More pages');
  });

  it('takes a disabled link out of the tab order', async () => {
    await render(`<a t0PaginationNext disabled href="#page-9"></a>`, { imports });
    const link = screen.getByRole('link', { name: 'Go to next page' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).toHaveAttribute('tabindex', '-1');
  });

  it('lets a user class win', async () => {
    await render(`<a t0PaginationLink href="#" size="default" class="px-6 font-bold">7</a>`, { imports });
    const link = screen.getByRole('link', { name: '7' });
    expect(link).toHaveClass('px-6', 'font-bold', 'h-8');
    expect(link).not.toHaveClass('px-2.5');
    expect(link).not.toHaveClass('font-medium');
  });

  it('lets an agent find every link by name and follow a page and a step', async () => {
    location.hash = '';
    const action = vi.fn();
    await render(pages, { imports, componentProperties: { action } });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => entry.label)).toEqual(['Go to previous page', '1', '2', '3', 'Go to next page']);

    const page = await agent.act({ steps: [{ ref: '3', action: 'press' }] });
    expect(page.ok, page.error?.message).toBe(true);
    expect(location.hash).toBe('#page-3');
    expect(action).toHaveBeenCalledWith('agent');

    const step = await agent.act({ steps: [{ ref: 'Go to previous page', action: 'press' }] });
    expect(step.ok, step.error?.message).toBe(true);
    expect(location.hash).toBe('#page-1');
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('does not let an agent follow a disabled step', async () => {
    location.hash = '';
    await render(`<a t0PaginationNext disabled href="#page-9" aria-label="Later results"></a>`, { imports });
    const result = await agent.act({ steps: [{ ref: 'Later results', action: 'press' }] });
    expect(result.ok).toBe(false);
    expect(location.hash).toBe('');
  });

  describe('with an indicator', () => {
    const indicated = `
      <nav t0Pagination>
        <span t0PaginationIndicator></span>
        <ul t0PaginationContent>
          <li t0PaginationItem><a t0PaginationPrevious href="#a" isActive></a></li>
          @for (number of [1, 2, 3]; track number) {
            <li t0PaginationItem><a t0PaginationLink href="#b" [isActive]="number === page()">{{ number }}</a></li>
          }
        </ul>
      </nav>`;
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((link) => link.textContent!.trim());
    const indicator = () => document.querySelector<HTMLElement>('[data-slot="pagination-indicator"]')!;

    it('is behind the current page, and follows it', async () => {
      const page = signal(2);
      const { fixture } = await render(indicated, { imports, componentProperties: { page } });
      expect(screen.getByRole('navigation')).toHaveAttribute('data-highlight');
      expect(indicator()).toHaveAttribute('aria-hidden', 'true');
      expect(targets()).toEqual(['2']);
      page.set(3);
      await fixture.whenStable();
      expect(targets()).toEqual(['3']);
    });

    it('is hidden when no page link is the current one, also while a step is active', async () => {
      const page = signal(2);
      const { fixture } = await render(indicated, { imports, componentProperties: { page } });
      page.set(9);
      await fixture.whenStable();
      expect(targets()).toEqual([]);
      expect(indicator()).toHaveAttribute('data-hidden');
    });

    it('writes nothing on a pagination without one', async () => {
      await mount();
      expect(screen.getByRole('navigation')).not.toHaveAttribute('data-highlight');
      expect(targets()).toEqual([]);
    });
  });
});
