import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';

@Component({
  selector: 'docs-popover-demo',
  imports: [
    Field,
    FieldLabel,
    Input,
    Popover,
    PopoverClose,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Popover>
      <button t0PopoverTrigger variant="outline">Dimensions</button>
      <div t0PopoverContent>
        <ng-container *t0PopupLazy>
          <div t0PopoverHeader>
            <h2 t0PopoverTitle>Dimensions</h2>
            <p t0PopoverDescription>Set the dimensions for the layer.</p>
          </div>
          <div t0Field orientation="horizontal">
            <label t0FieldLabel>Width</label>
            <input t0Input defaultValue="100%" class="w-32" />
          </div>
          <button t0PopoverClose variant="secondary" size="sm" class="self-end">Done</button>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PopoverDemo {}
