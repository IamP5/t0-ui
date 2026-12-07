import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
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
    Field,
    FieldLabel,
    Input,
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
        @for (item of sides; track item.side) {
          <ng-container t0Popover>
            <button t0PopoverTrigger variant="outline">{{ item.side }}</button>
            <div t0PopoverContent [side]="item.side">
              <div t0PopoverArrow></div>
              <div t0PopoverHeader>
                <h2 t0PopoverTitle>Dimensions</h2>
                <p t0PopoverDescription>Set the dimensions for the layer.</p>
              </div>
              <div t0Field orientation="horizontal">
                <label t0FieldLabel>{{ item.field }}</label>
                <input t0Input class="h-7 w-32" value="100%" />
              </div>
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
  protected readonly sides = [
    { side: 'top', field: 'Width' },
    { side: 'right', field: 'Height' },
    { side: 'bottom', field: 'Depth' },
    { side: 'left', field: 'Radius' },
  ] as const;
  protected readonly aligns = ['start', 'center', 'end'] as const;
}
