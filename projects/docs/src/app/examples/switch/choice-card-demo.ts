import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-choice-card-demo',
  imports: [Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle, Switch],
  template: `
    <div t0FieldGroup class="w-full max-w-sm">
      <label t0FieldLabel>
        <div t0Field orientation="horizontal">
          <div t0FieldContent>
            <div t0FieldTitle>Share across devices</div>
            <p t0FieldDescription>Focus is shared across devices, and turns off when you leave the app.</p>
          </div>
          <button t0Switch name="switch-share"></button>
        </div>
      </label>
      <label t0FieldLabel>
        <div t0Field orientation="horizontal">
          <div t0FieldContent>
            <div t0FieldTitle>Enable notifications</div>
            <p t0FieldDescription>Receive notifications when focus mode is enabled or disabled.</p>
          </div>
          <button t0Switch name="switch-notifications" defaultChecked></button>
        </div>
      </label>
    </div>
  `,
})
export class SwitchChoiceCardDemo {}
