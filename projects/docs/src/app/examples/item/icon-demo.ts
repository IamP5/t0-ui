import { Component } from '@angular/core';
import { LucideShieldAlert } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 'docs-item-icon-demo',
  imports: [Button, Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle, LucideShieldAlert],
  template: `
    <div class="flex w-full max-w-lg flex-col gap-6">
      <div t0Item variant="outline">
        <div t0ItemMedia variant="icon"><svg lucideShieldAlert /></div>
        <div t0ItemContent>
          <div t0ItemTitle>Security Alert</div>
          <p t0ItemDescription>New login detected from unknown device.</p>
        </div>
        <div t0ItemActions>
          <button t0Button size="sm" variant="outline">Review</button>
        </div>
      </div>
    </div>
  `,
})
export class ItemIconDemo {}
