import { render, screen } from '@testing-library/angular';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './empty';

const imports = [Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent];

describe('Empty', () => {
  it('gives every part its data-slot', async () => {
    await render(
      `<div t0Empty data-testid="empty">
         <div t0EmptyHeader data-testid="header">
           <div t0EmptyMedia data-testid="media"></div>
           <div t0EmptyTitle>No projects yet</div>
           <div t0EmptyDescription>Create your first project.</div>
         </div>
         <div t0EmptyContent data-testid="content">Actions</div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('empty')).toHaveAttribute('data-slot', 'empty');
    expect(screen.getByTestId('header')).toHaveAttribute('data-slot', 'empty-header');
    expect(screen.getByTestId('media')).toHaveAttribute('data-slot', 'empty-icon');
    expect(screen.getByText('No projects yet')).toHaveAttribute('data-slot', 'empty-title');
    expect(screen.getByText('Create your first project.')).toHaveAttribute(
      'data-slot',
      'empty-description',
    );
    expect(screen.getByTestId('content')).toHaveAttribute('data-slot', 'empty-content');
  });

  it('draws the media bare by default and as a tile with the icon variant', async () => {
    await render(
      `<div t0EmptyMedia data-testid="bare"></div>
       <div t0EmptyMedia variant="icon" data-testid="tile"></div>`,
      { imports },
    );
    const bare = screen.getByTestId('bare');
    expect(bare).toHaveAttribute('data-variant', 'default');
    expect(bare).toHaveClass('bg-transparent');
    expect(bare).not.toHaveClass('bg-muted');

    const tile = screen.getByTestId('tile');
    expect(tile).toHaveAttribute('data-variant', 'icon');
    expect(tile).toHaveClass('size-8', 'rounded-lg', 'bg-muted', 'text-foreground');
    expect(tile).not.toHaveClass('bg-transparent');
  });

  it('follows a variant that changes after the first render', async () => {
    const view = await render(`<div t0EmptyMedia [variant]="variant" data-testid="media"></div>`, {
      imports,
      componentProperties: { variant: 'default' as 'default' | 'icon' },
    });
    await view.rerender({ componentProperties: { variant: 'icon' } });
    expect(screen.getByTestId('media')).toHaveAttribute('data-variant', 'icon');
    expect(screen.getByTestId('media')).toHaveClass('bg-muted');
  });

  it('lets a user class win over the class it replaces', async () => {
    await render(
      `<div t0Empty class="gap-8 border p-12" data-testid="empty">
         <div t0EmptyContent class="flex-row justify-center gap-2" data-testid="content"></div>
       </div>`,
      { imports },
    );
    const empty = screen.getByTestId('empty');
    expect(empty).toHaveClass('gap-8', 'border', 'p-12', 'border-dashed');
    expect(empty).not.toHaveClass('gap-4');
    expect(empty).not.toHaveClass('p-6');

    const content = screen.getByTestId('content');
    expect(content).toHaveClass('flex-row', 'justify-center', 'gap-2');
    expect(content).not.toHaveClass('flex-col');
    expect(content).not.toHaveClass('gap-2.5');
  });

  it('sets the title in the heading font', async () => {
    await render(`<div t0EmptyTitle>No projects yet</div>`, { imports });
    expect(screen.getByText('No projects yet')).toHaveClass('font-heading');
  });
});
