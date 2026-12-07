import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import { Separator } from '@/components/ui/separator/separator';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemLink,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from './item';

const imports = [
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemLink,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
];

const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Item', () => {
  it('gives every part its data-slot', async () => {
    await render(
      `<div t0ItemGroup data-testid="group">
         <div t0Item data-testid="item">
           <div t0ItemHeader data-testid="header">Header</div>
           <div t0ItemMedia data-testid="media"></div>
           <div t0ItemContent data-testid="content">
             <div t0ItemTitle>Basic Item</div>
             <p t0ItemDescription>A simple item.</p>
           </div>
           <div t0ItemActions data-testid="actions"></div>
           <div t0ItemFooter data-testid="footer">Footer</div>
         </div>
       </div>`,
      { imports },
    );
    const slots: Record<string, string> = {
      group: 'item-group',
      item: 'item',
      header: 'item-header',
      media: 'item-media',
      content: 'item-content',
      actions: 'item-actions',
      footer: 'item-footer',
    };
    for (const [id, slot] of Object.entries(slots)) {
      expect(screen.getByTestId(id)).toHaveAttribute('data-slot', slot);
    }
    expect(screen.getByText('Basic Item')).toHaveAttribute('data-slot', 'item-title');
    expect(screen.getByText('A simple item.')).toHaveAttribute('data-slot', 'item-description');
  });

  it('makes the group a list to a screen reader, and writes no role on an item, as shadcn does', async () => {
    await render(`<div t0ItemGroup data-testid="group"><div t0Item data-testid="item">One</div></div>`, { imports });
    expect(screen.getByRole('list')).toBe(screen.getByTestId('group'));
    expect(screen.getByTestId('item')).not.toHaveAttribute('role');
  });

  it('draws the default variant and size, and writes both for the parts inside to read', async () => {
    await render(
      `<div t0Item data-testid="plain"></div>
       <div t0Item variant="muted" size="xs" data-testid="muted"></div>`,
      { imports },
    );
    const plain = screen.getByTestId('plain');
    expect(plain).toHaveAttribute('data-variant', 'default');
    expect(plain).toHaveAttribute('data-size', 'default');
    expect(plain).toHaveClass('border-transparent', 'px-3');
    expect(plain).not.toHaveClass('bg-muted/50');

    const muted = screen.getByTestId('muted');
    expect(muted).toHaveAttribute('data-variant', 'muted');
    expect(muted).toHaveAttribute('data-size', 'xs');
    expect(muted).toHaveClass('bg-muted/50', 'px-2.5');
    expect(muted).not.toHaveClass('px-3');
  });

  it('follows a variant and a size that change after the first render', async () => {
    const view = await render(`<div t0Item [variant]="variant" [size]="size" data-testid="item"></div>`, {
      imports,
      componentProperties: { variant: 'default' as 'default' | 'outline', size: 'default' as 'default' | 'xs' },
    });
    await view.rerender({ componentProperties: { variant: 'outline', size: 'xs' } });
    expect(screen.getByTestId('item')).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByTestId('item')).toHaveAttribute('data-size', 'xs');
    expect(screen.getByTestId('item')).toHaveClass('border-border', 'gap-2');
  });

  it('sizes an image in the media and leaves the default media bare', async () => {
    await render(
      `<div t0ItemMedia data-testid="bare"></div>
       <div t0ItemMedia variant="icon" data-testid="icon"></div>
       <div t0ItemMedia variant="image" data-testid="image"></div>`,
      { imports },
    );
    expect(screen.getByTestId('bare')).toHaveAttribute('data-variant', 'default');
    expect(screen.getByTestId('bare')).toHaveClass('bg-transparent');
    expect(screen.getByTestId('icon')).toHaveAttribute('data-variant', 'icon');
    expect(screen.getByTestId('icon')).not.toHaveClass('bg-transparent');
    expect(screen.getByTestId('image')).toHaveAttribute('data-variant', 'image');
    expect(screen.getByTestId('image')).toHaveClass('size-10', 'overflow-hidden', '[&_img]:object-cover');
  });

  it('lets a user class win over the class it replaces', async () => {
    await render(
      `<div t0Item class="gap-6 px-0" data-testid="item">
         <div t0ItemActions class="gap-4" data-testid="actions"></div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('item')).toHaveClass('gap-6', 'px-0', 'py-2.5');
    expect(screen.getByTestId('item')).not.toHaveClass('gap-2.5');
    expect(screen.getByTestId('item')).not.toHaveClass('px-3');
    expect(screen.getByTestId('actions')).toHaveClass('gap-4');
    expect(screen.getByTestId('actions')).not.toHaveClass('gap-2');
  });
});

describe('ItemLink', () => {
  it('is a link that draws as an item', async () => {
    await render(
      `<a t0ItemLink variant="outline" size="sm" href="/profile">
         <div t0ItemContent><div t0ItemTitle>Your profile has been verified.</div></div>
       </a>`,
      { imports },
    );
    const link = screen.getByRole('link', { name: 'Your profile has been verified.' });
    expect(link).toHaveAttribute('href', '/profile');
    expect(link).toHaveAttribute('data-variant', 'outline');
    expect(link).toHaveAttribute('data-size', 'sm');
    expect(link).toHaveClass('group/item', 'border-border', '[a]:hover:bg-muted');
  });

  it('takes a disabled link out of the tab order', async () => {
    await render(`<a t0ItemLink disabled href="/profile">Profile</a>`, { imports });
    const link = screen.getByRole('link', { name: 'Profile' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).toHaveAttribute('tabindex', '-1');
  });
});

describe('ItemSeparator', () => {
  it('is a ui-sdk separator, horizontal unless told otherwise', async () => {
    await render(
      `<div t0ItemSeparator data-testid="default"></div>
       <div t0ItemSeparator decorative data-testid="decorative"></div>`,
      { imports },
    );
    const line = screen.getByTestId('default');
    expect(line).toHaveAttribute('role', 'separator');
    expect(line).toHaveAttribute('data-orientation', 'horizontal');
    expect(line).toHaveAttribute('data-slot', 'separator');
    expect(screen.getByTestId('decorative')).toHaveAttribute('role', 'none');
  });

  it('draws as t0Separator does, with a margin above and below', async () => {
    await render(
      `<div t0Separator data-testid="plain"></div>
       <div t0ItemSeparator data-testid="item"></div>`,
      { imports: [ItemSeparator, Separator] },
    );
    const plain = [...screen.getByTestId('plain').classList];
    expect(plain.length).toBeGreaterThan(0);
    expect(screen.getByTestId('item')).toHaveClass(...plain, 'my-2');
  });
});

describe('Item and an agent', () => {
  it('shows an agent a linked item and the button in a row, and nothing for the plain parts', async () => {
    location.hash = '';
    const run = vi.fn();
    const followed = vi.fn();
    await render(
      `<div t0ItemGroup>
         <div t0Item variant="outline">
           <div t0ItemContent>
             <div t0ItemTitle>Basic Item</div>
             <p t0ItemDescription>A simple item with title and description.</p>
           </div>
           <div t0ItemActions>
             <button t0Button variant="outline" size="sm" (action)="run($event.source)">Action</button>
           </div>
         </div>
         <div t0ItemSeparator></div>
         <a t0ItemLink href="#profile" (action)="followed($event.source)">
           <div t0ItemContent><div t0ItemTitle>Your profile has been verified.</div></div>
         </a>
       </div>`,
      { imports: [...imports, Button], componentProperties: { run, followed } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Action'],
      ['button', 'Your profile has been verified.'],
    ]);

    const result = await agent.act({
      steps: [
        { ref: 'Action', action: 'press' },
        { ref: 'Your profile has been verified.', action: 'press' },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(run).toHaveBeenCalledWith('agent');
    expect(followed).toHaveBeenCalledWith('agent');
    expect(location.hash).toBe('#profile');
  });
});
