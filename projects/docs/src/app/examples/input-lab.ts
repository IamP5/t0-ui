import { Component } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-lab',
  imports: [Field, FieldError, FieldLabel, Input],
  template: `
    <div class="mx-auto grid max-w-sm gap-4">
      <input t0Input aria-label="Empty" placeholder="Placeholder" />
      <input t0Input aria-label="Filled" defaultValue="Ada Lovelace" />
      <input t0Input aria-label="Disabled" defaultValue="Disabled" disabled />
      <input t0Input aria-label="Read only" defaultValue="Read only" readOnly />
      <input t0Input aria-label="Required" placeholder="Required" required />
      <input t0Input aria-label="File" type="file" />
      <input t0Input aria-label="Password" type="password" defaultValue="secret" />
      <input t0Input aria-label="Search" type="search" placeholder="Search" />
      <input t0Input aria-label="Number" type="number" placeholder="0" />
      <div t0Field [invalid]="true">
        <label t0FieldLabel>Invalid</label>
        <input t0Input defaultValue="not an email" />
        <p t0FieldError>This needs to be an email.</p>
      </div>
    </div>
  `,
})
export class InputLab {}
