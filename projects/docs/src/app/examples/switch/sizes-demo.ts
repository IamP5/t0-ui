import { Component } from '@angular/core';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-sizes-demo',
  imports: [Field, FieldGroup, FieldLabel, Switch],
  template: `
    <div t0FieldGroup class="w-full max-w-[10rem]">
      <div t0Field orientation="horizontal">
        <button t0Switch name="switch-size-sm" size="sm"></button>
        <label t0FieldLabel>Small</label>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Switch name="switch-size-default" size="default"></button>
        <label t0FieldLabel>Default</label>
      </div>
    </div>
  `,
})
export class SwitchSizesDemo {}
