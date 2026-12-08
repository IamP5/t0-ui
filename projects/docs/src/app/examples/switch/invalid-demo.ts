import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-invalid-demo',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, Switch],
  template: `
    <div t0Field orientation="horizontal" class="max-w-sm" [invalid]="true">
      <div t0FieldContent>
        <label t0FieldLabel>Accept terms and conditions</label>
        <p t0FieldDescription>You must accept the terms and conditions to continue.</p>
      </div>
      <button t0Switch name="switch-terms"></button>
    </div>
  `,
})
export class SwitchInvalidDemo {}
