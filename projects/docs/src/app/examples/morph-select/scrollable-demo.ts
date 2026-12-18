import { Component } from '@angular/core';
import { MorphSelectContent } from '@/components/ui/morph-select/morph-select';
import { Select, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-morph-select-scrollable-demo',
  imports: [MorphSelectContent, PopupLazy, Select, SelectItem, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select [items]="hours" defaultValue="14:00">
      <button t0SelectTrigger aria-label="Start" class="w-32"><span t0SelectValue></span></button>
      <div t0MorphSelectContent class="min-w-32">
        <div *t0PopupLazy class="p-1">
          @for (hour of hours; track hour) {
            <div t0SelectItem [value]="hour">{{ hour }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class MorphSelectScrollableDemo {
  protected readonly hours = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0') + ':00');
}
