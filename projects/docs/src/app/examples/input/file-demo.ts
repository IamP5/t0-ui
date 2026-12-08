import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-file-demo',
  imports: [Field, FieldDescription, FieldLabel, Input],
  template: `
    <div t0Field>
      <label t0FieldLabel>Picture</label>
      <input t0Input type="file" />
      <p t0FieldDescription>Select a picture to upload.</p>
    </div>
  `,
})
export class InputFileDemo {}
