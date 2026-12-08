import { Component } from '@angular/core';
import { LucideEyeOff } from '@lucide/angular';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-input-group-inline-end-demo',
  imports: [Field, FieldDescription, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput, LucideEyeOff],
  template: `
    <div t0Field class="max-w-sm">
      <label t0FieldLabel>Input</label>
      <div t0InputGroup>
        <input t0InputGroupInput type="password" placeholder="Enter password" />
        <div t0InputGroupAddon align="inline-end">
          <svg lucideEyeOff />
        </div>
      </div>
      <p t0FieldDescription>Icon positioned at the end.</p>
    </div>
  `,
})
export class InputGroupInlineEndDemo {}
