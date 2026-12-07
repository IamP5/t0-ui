import { render, screen } from '@testing-library/angular';
import { Example, ExampleWrapper } from './example';

const imports = [ExampleWrapper, Example];

describe('ExampleWrapper', () => {
  it('puts its children in the grid, contentClass on the grid and class on the backdrop', async () => {
    await render(
      `<div t0ExampleWrapper contentClass="lg:grid-cols-1 md:grid-cols-3" class="bg-card" data-testid="backdrop"><p>Child</p></div>`,
      { imports },
    );
    const backdrop = screen.getByTestId('backdrop');
    const grid = screen.getByText('Child').parentElement!;
    expect(grid).toHaveAttribute('data-slot', 'example-wrapper');
    expect(grid.parentElement).toBe(backdrop);
    expect(backdrop).toHaveClass('w-full', 'bg-card');
    expect(backdrop).not.toHaveClass('bg-muted');
    expect(backdrop).not.toHaveClass('lg:grid-cols-1');
    expect(grid).toHaveClass('grid', 'md:grid-cols-3', 'lg:grid-cols-1');
    expect(grid).not.toHaveClass('md:grid-cols-2');
  });
});

describe('Example', () => {
  it('shows the title above the content box that holds its children', async () => {
    await render(`<div t0Example title="Variants & Sizes" data-testid="example"><p>Child</p></div>`, {
      imports,
    });
    const example = screen.getByTestId('example');
    const content = screen.getByText('Child').parentElement!;
    const title = screen.getByText('Variants & Sizes');
    expect(example).toHaveAttribute('data-slot', 'example');
    expect(content).toHaveAttribute('data-slot', 'example-content');
    expect(content.parentElement).toBe(example);
    expect(title.nextElementSibling).toBe(content);
    expect(title).toHaveClass('text-xs', 'text-muted-foreground');
    expect(content).toHaveClass('rounded-xl', 'bg-card', 'p-12');
  });

  it('draws no title element when no title is given', async () => {
    await render(`<div t0Example data-testid="example"><p>Child</p></div>`, { imports });
    expect(screen.getByTestId('example').children).toHaveLength(1);
  });

  it('sends contentClass to the content box and class to the host, and lets each win', async () => {
    await render(
      `<div t0Example contentClass="items-center justify-center" class="max-w-sm" data-testid="example"><p>Child</p></div>`,
      { imports },
    );
    const example = screen.getByTestId('example');
    const content = screen.getByText('Child').parentElement!;
    expect(content).toHaveClass('items-center', 'justify-center');
    expect(content).not.toHaveClass('items-start');
    expect(example).not.toHaveClass('items-center');
    expect(example).toHaveClass('max-w-sm');
    expect(example).not.toHaveClass('max-w-lg');
  });
});
