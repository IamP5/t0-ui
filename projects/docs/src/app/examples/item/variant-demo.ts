import { Component } from '@angular/core';
import { LucideInbox } from '@lucide/angular';
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 'docs-item-variant-demo',
  imports: [Item, ItemContent, ItemDescription, ItemMedia, ItemTitle, LucideInbox],
  template: `
    <div class="flex w-full max-w-md flex-col gap-6">
      <div t0Item>
        <div t0ItemMedia variant="icon"><svg lucideInbox /></div>
        <div t0ItemContent>
          <div t0ItemTitle>Default Variant</div>
          <p t0ItemDescription>Transparent background with no border.</p>
        </div>
      </div>
      <div t0Item variant="outline">
        <div t0ItemMedia variant="icon"><svg lucideInbox /></div>
        <div t0ItemContent>
          <div t0ItemTitle>Outline Variant</div>
          <p t0ItemDescription>Outlined style with a visible border.</p>
        </div>
      </div>
      <div t0Item variant="muted">
        <div t0ItemMedia variant="icon"><svg lucideInbox /></div>
        <div t0ItemContent>
          <div t0ItemTitle>Muted Variant</div>
          <p t0ItemDescription>Muted background for secondary content.</p>
        </div>
      </div>
    </div>
  `,
})
export class ItemVariantDemo {}
