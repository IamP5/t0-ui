import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-textarea-auto-resize-demo',
  imports: [Field, FieldDescription, FieldLabel, Textarea],
  template: `
    <div t0Field>
      <label t0FieldLabel>Delivery notes</label>
      <textarea t0Textarea autoResize class="max-h-40" placeholder="Where should we leave the parcel?"></textarea>
      <p t0FieldDescription>Grows with its text, up to 10rem. Then it scrolls.</p>
    </div>
  `,
})
export class TextareaAutoResizeDemo {}
