import { render, screen } from '@testing-library/angular';
import { Separator } from './separator';

describe('Separator', () => {
  it('is a horizontal separator by default', async () => {
    await render(`<div t0Separator></div>`, { imports: [Separator] });
    const line = screen.getByRole('separator');
    expect(line).toHaveAttribute('data-slot', 'separator');
    expect(line).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('runs vertically, and hides from assistive technology when decorative', async () => {
    await render(
      `<div t0Separator orientation="vertical" data-testid="v"></div>
       <div t0Separator decorative data-testid="d"></div>`,
      { imports: [Separator] },
    );
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
    expect(screen.getByTestId('d')).toHaveAttribute('role', 'none');
  });

  it('lets a user class win', async () => {
    await render(`<div t0Separator class="bg-primary"></div>`, { imports: [Separator] });
    const line = screen.getByRole('separator');
    expect(line).toHaveClass('bg-primary');
    expect(line).not.toHaveClass('bg-border');
  });
});
