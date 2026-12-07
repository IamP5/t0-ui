import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';

@Component({
  selector: 'docs-popover-demo',
  imports: [
    Input,
    Label,
    Popover,
    PopoverContent,
    PopoverDescription,
    PopoverTitle,
    PopoverTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Popover>
      <button t0PopoverTrigger variant="outline">Open popover</button>
      <div t0PopoverContent class="w-80">
        <ng-container *t0PopupLazy>
          <div class="grid gap-4">
            <div class="space-y-2">
              <h4 t0PopoverTitle class="leading-none">Dimensions</h4>
              <p t0PopoverDescription class="text-sm">Set the dimensions for the layer.</p>
            </div>
            <div class="grid gap-2">
              <div class="grid grid-cols-3 items-center gap-4">
                <label t0Label for="width">Width</label>
                <input t0Input id="width" defaultValue="100%" class="col-span-2 h-8" />
              </div>
              <div class="grid grid-cols-3 items-center gap-4">
                <label t0Label for="maxWidth">Max. width</label>
                <input t0Input id="maxWidth" defaultValue="300px" class="col-span-2 h-8" />
              </div>
              <div class="grid grid-cols-3 items-center gap-4">
                <label t0Label for="height">Height</label>
                <input t0Input id="height" defaultValue="25px" class="col-span-2 h-8" />
              </div>
              <div class="grid grid-cols-3 items-center gap-4">
                <label t0Label for="maxHeight">Max. height</label>
                <input t0Input id="maxHeight" defaultValue="none" class="col-span-2 h-8" />
              </div>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PopoverDemo {}
