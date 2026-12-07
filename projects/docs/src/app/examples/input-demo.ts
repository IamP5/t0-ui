import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-demo',
  imports: [Field, FieldDescription, FieldLabel, Input],
  template: `
    <div t0Field class="max-w-sm">
      <label t0FieldLabel>API Key</label>
      <input t0Input type="password" placeholder="sk-..." />
      <p t0FieldDescription>Your API key is encrypted and stored securely.</p>
    </div>
  `,
})
export class InputDemo {}
