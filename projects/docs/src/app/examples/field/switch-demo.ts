import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-field-switch-demo',
  imports: [Field, FieldLabel, Switch],
  template: `
    <div t0Field orientation="horizontal" class="w-fit">
      <label t0FieldLabel>Multi-factor authentication</label>
      <button t0Switch></button>
    </div>
  `,
})
export class FieldSwitchDemo {}
