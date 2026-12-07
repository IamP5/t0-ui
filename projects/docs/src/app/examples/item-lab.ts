import { Component } from '@angular/core';
import { LucideChevronRight, LucideInbox, LucidePlus } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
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
} from '@/components/ui/item/item';

const SWATCH =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23888'/%3E%3Ccircle cx='20' cy='16' r='7' fill='%23ddd'/%3E%3Crect x='7' y='26' width='26' height='14' rx='7' fill='%23ddd'/%3E%3C/svg%3E";

@Component({
  selector: 'docs-item-lab',
  imports: [
    Button,
    ButtonPrimitive,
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
    LucideChevronRight,
    LucideInbox,
    LucidePlus,
  ],
  template: `
    <div class="grid w-full items-start gap-8 lg:grid-cols-3">
      @for (variant of variants; track variant) {
        <div t0ItemGroup>
          @for (size of sizes; track size) {
            <div t0Item [variant]="variant" [size]="size">
              <div t0ItemMedia variant="icon"><svg lucideInbox /></div>
              <div t0ItemContent>
                <div t0ItemTitle>{{ variant }} variant, {{ size }} size</div>
                <p t0ItemDescription>The description turns smaller at the xs size.</p>
              </div>
              <div t0ItemActions>
                <button t0Button variant="outline" size="icon-sm" [aria-label]="'Add to ' + variant + ' ' + size">
                  <svg lucidePlus />
                </button>
              </div>
            </div>
          }
        </div>
      }

      <div t0ItemGroup class="lg:col-span-3">
        @for (size of sizes; track size) {
          <div t0Item variant="outline" [size]="size">
            <div t0ItemMedia variant="image"><img [src]="swatch" alt="" /></div>
            <div t0ItemContent>
              <div t0ItemTitle>Image media at the {{ size }} size</div>
              <p t0ItemDescription>
                The image follows the size of its item. Read the
                <a uiButton href="/components/item">{{ size }} image notes</a>.
              </p>
            </div>
            <div t0ItemContent>
              <p t0ItemDescription>A second content keeps its width.</p>
            </div>
          </div>
        }
      </div>

      <div t0ItemGroup class="lg:col-span-3">
        <div t0Item>
          <div t0ItemHeader>
            <span>Header across the row</span>
            <span class="text-muted-foreground">3 of 12</span>
          </div>
          <div t0ItemMedia><svg lucideInbox class="size-5" /></div>
          <div t0ItemContent>
            <div t0ItemTitle>Default media with a header and a footer</div>
            <p t0ItemDescription>The default media draws no surface, so the icon sets its own size.</p>
          </div>
          <div t0ItemActions>
            <button t0Button variant="outline" size="sm">Archive</button>
            <button t0Button size="sm">Reply</button>
          </div>
          <div t0ItemFooter>
            <span class="text-muted-foreground">Footer across the row</span>
          </div>
        </div>
        <div t0ItemSeparator></div>
        <a t0ItemLink variant="muted" href="/components/item">
          <div t0ItemContent>
            <div t0ItemTitle>A linked item after a separator</div>
            <p t0ItemDescription>The whole row is the link, and it turns muted under the pointer.</p>
          </div>
          <div t0ItemActions><svg lucideChevronRight class="size-4" /></div>
        </a>
        <a t0ItemLink variant="outline" disabled href="/components/item">
          <div t0ItemContent>
            <div t0ItemTitle>A disabled linked item</div>
            <p t0ItemDescription>
              It skips the tab order and a click does not follow it, but it looks like the others: shadcn's item
              draws no disabled state either.
            </p>
          </div>
        </a>
      </div>
    </div>
  `,
})
export class ItemLab {
  protected readonly variants = ['default', 'outline', 'muted'] as const;
  protected readonly sizes = ['default', 'sm', 'xs'] as const;
  protected readonly swatch = SWATCH;
}
