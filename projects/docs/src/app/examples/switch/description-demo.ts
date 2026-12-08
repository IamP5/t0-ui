import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-description-demo',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, Switch],
  template: `
    <div t0Field orientation="horizontal" class="max-w-sm">
      <div t0FieldContent>
        <label t0FieldLabel>Share across devices</label>
        <p t0FieldDescription>Focus is shared across devices, and turns off when you leave the app.</p>
      </div>
      <button t0Switch name="switch-focus-mode"></button>
    </div>
  `,
})
export class SwitchDescriptionDemo {}
