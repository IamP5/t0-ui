import { Component, signal } from '@angular/core';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import { IconMorph } from '@/components/ui/icon-morph/icon-morph';

@Component({
  selector: 'docs-icon-morph-disclosure-demo',
  imports: [Collapsible, CollapsiblePanel, CollapsibleTrigger, IconMorph],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-1 text-sm">
      <div t0Collapsible [(open)]="shipping">
        <button t0CollapsibleTrigger variant="ghost" class="w-full justify-between">
          Shipping
          <svg t0IconMorph pair="plus-minus" [state]="shipping()" />
        </button>
        <div t0CollapsiblePanel class="motion-collapse">
          <p class="px-3 py-2 text-muted-foreground">Orders leave our warehouse within two days.</p>
        </div>
      </div>
      <div t0Collapsible [(open)]="returns">
        <button t0CollapsibleTrigger variant="ghost" class="w-full justify-between">
          Returns
          <svg t0IconMorph pair="chevron-down-up" [state]="returns()" />
        </button>
        <div t0CollapsiblePanel class="motion-collapse">
          <p class="px-3 py-2 text-muted-foreground">Send anything back within 30 days.</p>
        </div>
      </div>
    </div>
  `,
})
export class IconMorphDisclosureDemo {
  protected readonly shipping = signal(false);
  protected readonly returns = signal(false);
}
