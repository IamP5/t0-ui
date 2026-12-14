import { render, screen } from '@testing-library/angular';
import { Kbd, KbdGroup } from './kbd';

const imports = [Kbd, KbdGroup];

describe('Kbd', () => {
  it('marks a key and a group of keys with their data-slot', async () => {
    await render(
      `<kbd t0KbdGroup data-testid="group"><kbd t0Kbd>Ctrl</kbd><span>+</span><kbd t0Kbd>B</kbd></kbd>`,
      { imports },
    );
    const group = screen.getByTestId('group');
    expect(group).toHaveAttribute('data-slot', 'kbd-group');
    expect(group).toHaveClass('inline-flex', 'gap-1');
    expect(group).toHaveTextContent('Ctrl+B');
    expect(screen.getByText('Ctrl')).toHaveAttribute('data-slot', 'kbd');
    expect(screen.getByText('B')).toHaveClass('bg-muted', 'text-muted-foreground');
  });

  it('keeps a key out of the way of the pointer and of text selection', async () => {
    await render(`<kbd t0Kbd>Esc</kbd>`, { imports });
    expect(screen.getByText('Esc')).toHaveClass('pointer-events-none', 'select-none');
  });

  it('draws a key held down while `pressed` is true', async () => {
    const { fixture, rerender } = await render(`<kbd t0Kbd [pressed]="held">K</kbd><kbd t0Kbd pressed>Esc</kbd>`, {
      imports,
      componentProperties: { held: false },
    });
    const key = screen.getByText('K');
    expect(key).not.toHaveAttribute('data-pressed');
    expect(screen.getByText('Esc')).toHaveAttribute('data-pressed', '');
    await rerender({ componentProperties: { held: true } });
    await fixture.whenStable();
    expect(key).toHaveAttribute('data-pressed', '');
    await rerender({ componentProperties: { held: false } });
    await fixture.whenStable();
    expect(key).not.toHaveAttribute('data-pressed');
  });

  it('lets a user class win on both parts', async () => {
    await render(
      `<kbd t0KbdGroup class="gap-3" data-testid="group"><kbd t0Kbd class="bg-emerald-600 px-2">K</kbd></kbd>`,
      { imports },
    );
    const key = screen.getByText('K');
    expect(key).toHaveClass('bg-emerald-600', 'px-2');
    expect(key).not.toHaveClass('bg-muted');
    expect(key).not.toHaveClass('px-1');
    expect(screen.getByTestId('group')).toHaveClass('gap-3');
    expect(screen.getByTestId('group')).not.toHaveClass('gap-1');
  });
});
