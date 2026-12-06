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
  `,
})
export class PopoverLab {
  protected readonly sides = ['top', 'right', 'bottom', 'left'] as const;
}
