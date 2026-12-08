import { Component } from '@angular/core';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-popover-basic-demo',
  imports: [Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger, PopupLazy],
  template: `
    <ng-container t0Popover>
      <button t0PopoverTrigger variant="outline" class="w-fit">Open Popover</button>
      <div t0PopoverContent align="start">
        <ng-container *t0PopupLazy>
          <div t0PopoverHeader>
            <h2 t0PopoverTitle>Dimensions</h2>
            <p t0PopoverDescription>Set the dimensions for the layer.</p>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PopoverBasicDemo {}
