import { Component } from '@angular/core';
import { LucideChevronsUpDown } from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';

@Component({
  selector: 'docs-collapsible-animated-demo',
  imports: [Collapsible, CollapsiblePanel, CollapsibleTrigger, LucideChevronsUpDown],
  template: `
    <div t0Collapsible class="w-[350px] max-w-full text-sm">
      <button t0CollapsibleTrigger variant="outline" class="w-full justify-between">
        Delivery notes
        <svg lucideChevronsUpDown data-icon="inline-end" />
      </button>
      <div t0CollapsiblePanel class="motion-collapse">
        <div class="flex flex-col gap-2 pt-3 text-muted-foreground">
          <p>Ring the second bell. The first one belongs to the bakery.</p>
          <p>The parcel fits in the locker next to the stairs. Its code is in the confirmation email.</p>
        </div>
      </div>
    </div>
  `,
})
export class CollapsibleAnimatedDemo {}
