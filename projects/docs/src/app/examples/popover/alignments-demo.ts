import { Component } from '@angular/core';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-popover-alignments-demo',
  imports: [Popover, PopoverContent, PopoverTitle, PopoverTrigger, PopupLazy],
  template: `
    <div class="flex gap-6">
      @for (item of alignments; track item.align) {
        <ng-container t0Popover>
          <button t0PopoverTrigger variant="outline" size="sm">{{ item.label }}</button>
          <div t0PopoverContent [align]="item.align" class="w-40">
            <ng-container *t0PopupLazy>
              <p t0PopoverTitle class="font-normal">Aligned to {{ item.align }}</p>
            </ng-container>
          </div>
        </ng-container>
      }
    </div>
  `,
})
export class PopoverAlignmentsDemo {
  protected readonly alignments = [
    { align: 'start', label: 'Start' },
    { align: 'center', label: 'Center' },
    { align: 'end', label: 'End' },
  ] as const;
}
