import { Component } from '@angular/core';
import { LucideInfo } from '@lucide/angular';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-input-input-group-demo',
  imports: [Field, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput, InputGroupText, LucideInfo],
  template: `
    <div t0Field>
      <label t0FieldLabel>Website URL</label>
      <div t0InputGroup>
        <input t0InputGroupInput placeholder="example.com" />
        <div t0InputGroupAddon><span t0InputGroupText>https://</span></div>
        <div t0InputGroupAddon align="inline-end"><svg lucideInfo /></div>
      </div>
    </div>
  `,
})
export class InputInputGroupDemo {}
