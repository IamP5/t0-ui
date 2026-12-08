import { Component, signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Marker, MarkerContent, MarkerIcon } from './marker';

const imports = [Marker, MarkerIcon, MarkerContent];
// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

@Component({
  imports: [...imports, ButtonPrimitive],
  template: `
    <a t0Marker uiButton href="#branch" (action)="opened.set(true)">
      <span t0MarkerIcon>*</span>
      <span t0MarkerContent>Open the branch</span>
    </a>
    <p>{{ opened() ? 'Branch opened' : 'Branch closed' }}</p>
  `,
})
class LinkHost {
  readonly opened = signal(false);
}

describe('Marker', () => {
  it('gives every part its data-slot and says its variant on the root', async () => {
    await render(
      `<div t0Marker data-testid="marker">
         <span t0MarkerIcon data-testid="icon">*</span>
         <span t0MarkerContent>Switched to a new branch</span>
       </div>`,
      { imports },
    );
    const marker = screen.getByTestId('marker');
    expect(marker).toHaveAttribute('data-slot', 'marker');
    expect(marker).toHaveAttribute('data-variant', 'default');
    expect(marker).toHaveClass('flex', 'text-sm', 'text-muted-foreground');
    expect(screen.getByTestId('icon')).toHaveAttribute('data-slot', 'marker-icon');
    expect(screen.getByText('Switched to a new branch')).toHaveAttribute('data-slot', 'marker-content');
  });

  it('hides the icon from a screen reader, so the content alone is read', async () => {
    const { container } = await render(
      `<div t0Marker role="status"><span t0MarkerIcon>*</span><span t0MarkerContent>Thinking</span></div>`,
      { imports },
    );
    expect(within(container).getByRole('status')).toHaveAccessibleName('');
    expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true');
    expect(within(container).getByRole('status')).toHaveTextContent('Thinking');
  });

  it('draws a rule on both sides of a separator and a border under a border marker', async () => {
    await render(
      `<div t0Marker variant="separator" data-testid="separator"><span t0MarkerContent>Compacted</span></div>
       <div t0Marker variant="border" data-testid="border"><span t0MarkerContent>Earlier</span></div>`,
      { imports },
    );
    const separator = screen.getByTestId('separator');
    expect(separator).toHaveAttribute('data-variant', 'separator');
    expect(separator).toHaveClass('before:flex-1', 'before:h-px', 'after:flex-1', 'after:h-px');
    expect(separator).not.toHaveClass('border-b');
    const border = screen.getByTestId('border');
    expect(border).toHaveAttribute('data-variant', 'border');
    expect(border).toHaveClass('border-b', 'border-border', 'pb-2');
    expect(border).not.toHaveClass('before:h-px');
  });

  it('works on the element the app writes and keeps its role', async () => {
    const { container } = await render(`<p t0Marker role="status"><span t0MarkerContent>Saved</span></p>`, { imports });
    const status = within(container).getByRole('status');
    expect(status.tagName).toBe('P');
    expect(status).toHaveAttribute('data-slot', 'marker');
  });

  it('lets a user class win on every part', async () => {
    await render(
      `<div t0Marker class="gap-4 text-foreground" data-testid="marker">
         <span t0MarkerIcon class="size-6" data-testid="icon">*</span>
         <span t0MarkerContent class="min-w-8">Content</span>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('marker')).toHaveClass('gap-4', 'text-foreground');
    expect(screen.getByTestId('marker')).not.toHaveClass('gap-2');
    expect(screen.getByTestId('marker')).not.toHaveClass('text-muted-foreground');
    expect(screen.getByTestId('icon')).toHaveClass('size-6');
    expect(screen.getByTestId('icon')).not.toHaveClass('size-4');
    expect(screen.getByText('Content')).toHaveClass('min-w-8');
    expect(screen.getByText('Content')).not.toHaveClass('min-w-0');
  });

  it('lets an agent find and press a marker that is a link', async () => {
    await render(LinkHost);
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries.map((entry) => `${entry.component}: ${entry.label}`)).toEqual(['button: Open the branch']);

    const link = screen.getByRole('link', { name: 'Open the branch' });
    expect(link).toHaveAttribute('data-variant', 'default');
    expect(link).toHaveClass('text-muted-foreground', '[a]:hover:text-foreground');

    const result = await agent.act({ steps: [{ ref: 'Open the branch', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(await screen.findByText('Branch opened')).toBeInTheDocument();
  });
});
