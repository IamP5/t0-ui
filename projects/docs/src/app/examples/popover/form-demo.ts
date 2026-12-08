import { Component } from '@angular/core';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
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
  selector: 'docs-popover-form-demo',
  imports: [
    Field,
    FieldGroup,
    FieldLabel,
    Input,
    Popover,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Popover>
      <button t0PopoverTrigger variant="outline">Open Popover</button>
      <div t0PopoverContent align="start" class="w-64">
        <ng-container *t0PopupLazy>
          <div t0PopoverHeader>
            <h2 t0PopoverTitle>Dimensions</h2>
            <p t0PopoverDescription>Set the dimensions for the layer.</p>
          </div>
          <div t0FieldGroup class="gap-4">
            <div t0Field orientation="horizontal">
              <label t0FieldLabel class="w-1/2 has-[>[data-slot=field]]:w-full">Width</label>
              <input t0Input defaultValue="100%" />
            </div>
            <div t0Field orientation="horizontal">
              <label t0FieldLabel class="w-1/2 has-[>[data-slot=field]]:w-full">Height</label>
              <input t0Input defaultValue="25px" />
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PopoverFormDemo {}
