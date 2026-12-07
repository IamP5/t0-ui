import { Component, signal } from '@angular/core';
import { LucideChevronsUpDown } from '@lucide/angular';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@/components/ui/collapsible/collapsible';

@Component({
  selector: 'docs-collapsible-demo',
  imports: [Collapsible, CollapsiblePanel, CollapsibleTrigger, LucideChevronsUpDown],
  template: `
    <div t0Collapsible [(open)]="open" class="flex w-[350px] flex-col gap-2">
      <div class="flex items-center justify-between gap-4 px-4">
        <h4 class="text-sm font-semibold">Order #4189</h4>
        <button t0CollapsibleTrigger variant="ghost" size="icon" class="size-8">
          <svg lucideChevronsUpDown />
          <span class="sr-only">Toggle details</span>
        </button>
      </div>
      <div class="flex items-center justify-between rounded-md border px-4 py-2 text-sm">
        <span class="text-muted-foreground">Status</span>
        <span class="font-medium">Shipped</span>
      </div>
      <div t0CollapsiblePanel class="flex flex-col gap-2">
        <div class="rounded-md border px-4 py-2 text-sm">
          <p class="font-medium">Shipping address</p>
          <p class="text-muted-foreground">100 Market St, San Francisco</p>
        </div>
        <div class="rounded-md border px-4 py-2 text-sm">
          <p class="font-medium">Items</p>
          <p class="text-muted-foreground">2x Studio Headphones</p>
        </div>
      </div>
    </div>
  `,
})
export class CollapsibleDemo {
  protected readonly open = signal(false);
}
