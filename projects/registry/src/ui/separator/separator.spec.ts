import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import { Separator } from './separator';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Separator', () => {
  it('is a horizontal separator by default', async () => {
    await render(`<div t0Separator></div>`, { imports: [Separator] });
    const line = screen.getByRole('separator');
    expect(line).toHaveAttribute('data-slot', 'separator');
    expect(line).toHaveAttribute('data-orientation', 'horizontal');
    expect(line).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('runs vertically, and hides from assistive technology when decorative', async () => {
    await render(
      `<div t0Separator orientation="vertical" data-testid="v"></div>
       <div t0Separator decorative data-testid="d"></div>`,
      { imports: [Separator] },
    );
    expect(screen.getByRole('separator')).toBe(screen.getByTestId('v'));
    expect(screen.getByTestId('v')).toHaveAttribute('aria-orientation', 'vertical');
    expect(screen.getByTestId('d')).toHaveAttribute('role', 'none');
    expect(screen.getByTestId('d')).not.toHaveAttribute('aria-orientation');
  });

  it('follows an orientation that changes after the first render', async () => {
    const { rerender } = await render(`<div t0Separator [orientation]="orientation"></div>`, {
      imports: [Separator],
      componentProperties: { orientation: 'horizontal' },
    });
    await rerender({ componentProperties: { orientation: 'vertical' } });
    expect(screen.getByRole('separator')).toHaveAttribute('data-orientation', 'vertical');
  });

  it('works on an hr, and never takes focus', async () => {
    await render(`<hr t0Separator />`, { imports: [Separator] });
    const line = screen.getByRole('separator');
    expect(line.tagName).toBe('HR');
    expect(line).not.toHaveAttribute('tabindex');
  });

  it('lets a user class win', async () => {
    await render(`<div t0Separator class="bg-primary"></div>`, { imports: [Separator] });
    const line = screen.getByRole('separator');
    expect(line).toHaveClass('bg-primary', 'shrink-0');
    expect(line).not.toHaveClass('bg-border');
  });

  it('gives an agent nothing to act on, and stays out of the way of the controls it divides', async () => {
    const open = vi.fn();
    await render(
      `<div class="flex h-5 items-center gap-4">
         <button t0Button variant="ghost" (click)="open('docs')">Docs</button>
         <div t0Separator orientation="vertical"></div>
         <button t0Button variant="ghost" (click)="open('source')">Source</button>
       </div>`,
      { imports: [Button, Separator], componentProperties: { open } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Docs'],
      ['button', 'Source'],
    ]);
    const result = await agent.act({
      steps: [
        { ref: 'Docs', action: 'press' },
        { ref: 'Source', action: 'press' },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(open.mock.calls).toEqual([['docs'], ['source']]);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
  });
});
