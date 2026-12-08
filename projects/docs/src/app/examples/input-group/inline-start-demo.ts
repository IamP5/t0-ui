import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-input-group-inline-start-demo',
  imports: [Field, FieldDescription, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput, LucideSearch],
  template: `
    <div t0Field class="max-w-sm">
      <label t0FieldLabel>Input</label>
      <div t0InputGroup>
        <input t0InputGroupInput placeholder="Search..." />
        <div t0InputGroupAddon align="inline-start">
          <svg lucideSearch class="text-muted-foreground" />
        </div>
      </div>
      <p t0FieldDescription>Icon positioned at the start.</p>
    </div>
  `,
})
export class InputGroupInlineStartDemo {}
