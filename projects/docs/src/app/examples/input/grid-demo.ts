import { Component } from '@angular/core';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-grid-demo',
  imports: [Field, FieldGroup, FieldLabel, Input],
  template: `
    <div t0FieldGroup class="grid max-w-sm grid-cols-2">
      <div t0Field>
        <label t0FieldLabel>First Name</label>
        <input t0Input placeholder="Jordan" />
      </div>
      <div t0Field>
        <label t0FieldLabel>Last Name</label>
        <input t0Input placeholder="Lee" />
      </div>
    </div>
  `,
})
export class InputGridDemo {}
