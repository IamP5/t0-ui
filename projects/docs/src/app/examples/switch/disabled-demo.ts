import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-disabled-demo',
  imports: [Field, FieldLabel, Switch],
  template: `
    <div t0Field orientation="horizontal" disabled class="w-fit">
      <button t0Switch name="switch-disabled-unchecked"></button>
      <label t0FieldLabel>Disabled</label>
    </div>
  `,
})
export class SwitchDisabledDemo {}
