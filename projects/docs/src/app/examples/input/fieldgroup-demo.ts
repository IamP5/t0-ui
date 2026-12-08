import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-fieldgroup-demo',
  imports: [Button, Field, FieldDescription, FieldGroup, FieldLabel, Input],
  template: `
    <div t0FieldGroup>
      <div t0Field>
        <label t0FieldLabel>Name</label>
        <input t0Input placeholder="Jordan Lee" />
      </div>
      <div t0Field>
        <label t0FieldLabel>Email</label>
        <input t0Input type="email" placeholder="name@example.com" />
        <p t0FieldDescription>We'll send updates to this address.</p>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Button type="reset" variant="outline">Reset</button>
        <button t0Button type="submit">Submit</button>
      </div>
    </div>
  `,
})
export class InputFieldgroupDemo {}
