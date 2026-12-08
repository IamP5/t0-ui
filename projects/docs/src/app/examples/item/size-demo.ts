import { Component } from '@angular/core';
import { LucideInbox } from '@lucide/angular';
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 'docs-item-size-demo',
  imports: [Item, ItemContent, ItemDescription, ItemMedia, ItemTitle, LucideInbox],
  template: `
    <div class="flex w-full max-w-md flex-col gap-6">
      <div t0Item variant="outline">
        <div t0ItemMedia variant="icon"><svg lucideInbox /></div>
        <div t0ItemContent>
          <div t0ItemTitle>Default Size</div>
          <p t0ItemDescription>The standard size for most use cases.</p>
        </div>
      </div>
      <div t0Item variant="outline" size="sm">
        <div t0ItemMedia variant="icon"><svg lucideInbox /></div>
        <div t0ItemContent>
          <div t0ItemTitle>Small Size</div>
          <p t0ItemDescription>A compact size for dense layouts.</p>
        </div>
      </div>
      <div t0Item variant="outline" size="xs">
        <div t0ItemMedia variant="icon"><svg lucideInbox /></div>
        <div t0ItemContent>
          <div t0ItemTitle>Extra Small Size</div>
          <p t0ItemDescription>The most compact size available.</p>
        </div>
      </div>
    </div>
  `,
})
export class ItemSizeDemo {}
