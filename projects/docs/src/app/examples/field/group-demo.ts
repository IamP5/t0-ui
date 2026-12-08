import { Component } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field/field';

@Component({
  selector: 'docs-field-group-demo',
  imports: [Button, Checkbox, Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator, FieldSet],
  template: `
    <div t0FieldGroup class="w-full max-w-xs">
      <fieldset t0FieldSet class="gap-3">
        <label t0FieldLabel>Responses</label>
        <p t0FieldDescription>
          Get notified when ChatGPT responds to requests that take time, like research or image generation.
        </p>
        <div t0FieldGroup class="gap-3">
          <div t0Field orientation="horizontal">
            <button t0Checkbox defaultChecked disabled></button>
            <label t0FieldLabel class="font-normal">
              Push notifications<span class="sr-only">, responses</span>
            </label>
          </div>
        </div>
      </fieldset>
      <div t0FieldSeparator></div>
      <fieldset t0FieldSet class="gap-3">
        <label t0FieldLabel>Tasks</label>
        <p t0FieldDescription>Get notified when tasks you've created have updates. <a uiButton href="#">Manage tasks</a></p>
        <div t0FieldGroup class="gap-3">
          <div t0Field orientation="horizontal">
            <button t0Checkbox></button>
            <label t0FieldLabel class="font-normal">
              Push notifications<span class="sr-only">, tasks</span>
            </label>
          </div>
          <div t0Field orientation="horizontal">
            <button t0Checkbox></button>
            <label t0FieldLabel class="font-normal">
              Email notifications<span class="sr-only">, tasks</span>
            </label>
          </div>
        </div>
      </fieldset>
    </div>
  `,
})
export class FieldGroupDemo {}
