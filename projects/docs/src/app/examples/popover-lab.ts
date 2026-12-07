import { Component } from '@angular/core';
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';

@Component({
  selector: 'docs-popover-lab',
  imports: [
    Popover,
    PopoverArrow,
    PopoverClose,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2">
        @for (side of sides; track side) {
          <ng-container t0Popover>
            <button t0PopoverTrigger variant="outline">{{ side }}</button>
            <div t0PopoverContent [side]="side">
              <div t0PopoverArrow></div>
              <div t0PopoverHeader>
                <h2 t0PopoverTitle>Dimensions</h2>
                <p t0PopoverDescription>Set the dimensions for the layer.</p>
              </div>
              <label class="flex items-center justify-between gap-2 text-sm">
                Width
                <input class="h-7 w-32 rounded-md border bg-transparent px-2" value="100%" />
              </label>
              <button t0PopoverClose variant="secondary" size="sm" class="self-end">Done</button>
            </div>
          </ng-container>
        }
      </div>
      <div class="flex flex-wrap gap-2">
        @for (align of aligns; track align) {
          <ng-container t0Popover>
            <button t0PopoverTrigger variant="outline">{{ align }}</button>
            <div t0PopoverContent [align]="align" class="w-40">
              <h2 t0PopoverTitle>Aligned {{ align }}</h2>
              <p t0PopoverDescription>No header, no arrow.</p>
            </div>
          </ng-container>
        }
      </div>
    </div>
  `,
})
export class PopoverLab {
  protected readonly sides = ['top', 'right', 'bottom', 'left'] as const;
  protected readonly aligns = ['start', 'center', 'end'] as const;
}
