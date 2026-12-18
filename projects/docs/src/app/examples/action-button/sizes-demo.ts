import { Component } from '@angular/core';
import { ActionButton } from '@/components/ui/action-button/action-button';

@Component({
  selector: 'docs-action-button-sizes-demo',
  imports: [ActionButton],
  template: `
    <div class="flex flex-wrap items-center gap-3">
      @for (size of sizes; track size) {
        <button t0ActionButton [size]="size" arrow (action)="$event.waitUntil(save())">Save {{ size }}</button>
      }
    </div>
  `,
})
export class ActionButtonSizesDemo {
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;

  protected save(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
