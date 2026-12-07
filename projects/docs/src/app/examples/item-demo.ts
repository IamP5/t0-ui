import { Component } from '@angular/core';
import { LucideBadgeCheck, LucideChevronRight } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemLink,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item/item';

@Component({
  selector: 'docs-item-demo',
  imports: [
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemLink,
    ItemMedia,
    ItemTitle,
    LucideBadgeCheck,
    LucideChevronRight,
  ],
  template: `
    <div class="flex w-full max-w-md flex-col gap-6">
      <div t0Item variant="outline">
        <div t0ItemContent>
          <div t0ItemTitle>Basic Item</div>
          <p t0ItemDescription>A simple item with title and description.</p>
        </div>
        <div t0ItemActions>
          <button t0Button variant="outline" size="sm">Action</button>
        </div>
      </div>
      <a t0ItemLink variant="outline" size="sm" href="#">
        <div t0ItemMedia>
          <svg lucideBadgeCheck class="size-5" />
        </div>
        <div t0ItemContent>
          <div t0ItemTitle>Your profile has been verified.</div>
        </div>
        <div t0ItemActions>
          <svg lucideChevronRight class="size-4" />
        </div>
      </a>
    </div>
  `,
})
export class ItemDemo {}
