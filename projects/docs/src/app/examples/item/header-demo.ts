import { Component } from '@angular/core';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemHeader, ItemTitle } from '@/components/ui/item/item';

const models = [
  {
    name: 'v0-1.5-sm',
    description: 'Everyday tasks and UI generation.',
    image: 'https://images.unsplash.com/photo-1650804068570-7fb2e3dbf888?q=80&w=640&auto=format&fit=crop',
  },
  {
    name: 'v0-1.5-lg',
    description: 'Advanced thinking or reasoning.',
    image: 'https://images.unsplash.com/photo-1610280777472-54133d004c8c?q=80&w=640&auto=format&fit=crop',
  },
  {
    name: 'v0-2.0-mini',
    description: 'Open Source model for everyone.',
    image: 'https://images.unsplash.com/photo-1602146057681-08560aee8cde?q=80&w=640&auto=format&fit=crop',
  },
];

@Component({
  selector: 'docs-item-header-demo',
  imports: [Item, ItemContent, ItemDescription, ItemGroup, ItemHeader, ItemTitle],
  template: `
    <div class="flex w-full max-w-xl flex-col gap-6">
      <div t0ItemGroup class="grid grid-cols-3 gap-4">
        @for (model of models; track model.name) {
          <div t0Item variant="outline" role="listitem">
            <div t0ItemHeader>
              <img
                [src]="model.image"
                [alt]="model.name"
                width="128"
                height="128"
                class="aspect-square w-full rounded-sm object-cover"
              />
            </div>
            <div t0ItemContent>
              <div t0ItemTitle>{{ model.name }}</div>
              <p t0ItemDescription>{{ model.description }}</p>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class ItemHeaderDemo {
  protected readonly models = models;
}
