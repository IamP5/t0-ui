import { Component, signal } from '@angular/core';
import { LucideChevronsUpDown } from '@lucide/angular';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@/components/ui/collapsible/collapsible';

@Component({
  selector: 'docs-collapsible-lab',
  imports: [Collapsible, CollapsiblePanel, CollapsibleTrigger, LucideChevronsUpDown],
  template: `
    <div class="flex max-w-sm flex-col gap-8">
      <div t0Collapsible class="flex flex-col items-start gap-2">
        <button t0CollapsibleTrigger variant="outline">Shipping address</button>
        <div t0CollapsiblePanel class="text-sm">100 Market St, San Francisco</div>
      </div>

      <div t0Collapsible defaultOpen class="flex flex-col items-start gap-2">
        <button t0CollapsibleTrigger variant="secondary" size="sm">Starts open</button>
        <div t0CollapsiblePanel class="text-sm">This panel shows on the first render.</div>
      </div>

      <div t0Collapsible disabled class="flex flex-col items-start gap-2">
        <button t0CollapsibleTrigger variant="outline">Gift options</button>
        <div t0CollapsiblePanel class="text-sm">Add a gift message and wrapping.</div>
      </div>

      <div t0Collapsible class="flex flex-col items-start gap-2">
        <button t0CollapsibleTrigger variant="link">Animated height</button>
        <div t0CollapsiblePanel class="motion-collapse text-sm">
          <p class="pt-1">The motion-collapse class moves the height between zero and the height of the content.</p>
        </div>
      </div>

      <div t0Collapsible class="flex flex-col items-start gap-2">
        <button t0CollapsibleTrigger variant="outline">Ingredients</button>
        <div t0CollapsiblePanel hiddenUntilFound class="text-sm">
          Flour, butter, brown sugar, eggs and a pinch of cardamom. Find in page opens this panel.
        </div>
      </div>

      <div t0Collapsible [(open)]="open" class="flex flex-col gap-2">
        <div class="flex items-center justify-between gap-4">
          <p class="text-sm font-semibold">Recovery codes are {{ open() ? 'shown' : 'hidden' }}</p>
          <button t0CollapsibleTrigger variant="ghost" size="icon" class="size-8">
            <svg lucideChevronsUpDown />
            <span class="sr-only">Toggle recovery codes</span>
          </button>
        </div>
        <div t0CollapsiblePanel keepMounted class="text-sm text-muted-foreground">7KQ2-M9XD, P4TR-8HZC</div>
      </div>

      <div t0Collapsible class="flex flex-col items-start gap-2">
        <button t0CollapsibleTrigger class="text-sm font-medium underline-offset-4 hover:underline">Unstyled trigger</button>
        <div t0CollapsiblePanel class="text-sm">A trigger with no variant has no button classes.</div>
      </div>
    </div>
  `,
})
export class CollapsibleLab {
  protected readonly open = signal(true);
}
