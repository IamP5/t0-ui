import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field/field';

@Component({
  selector: 'docs-field-checkbox-demo',
  imports: [Checkbox, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSeparator, FieldSet],
  template: `
    <div t0FieldGroup class="w-full max-w-xs">
      <fieldset t0FieldSet>
        <legend t0FieldLegend variant="label">Show these items on the desktop</legend>
        <p t0FieldDescription>Select the items you want to show on the desktop.</p>
        <div t0FieldGroup class="gap-3">
          <div t0Field orientation="horizontal">
            <button t0Checkbox></button>
            <label t0FieldLabel class="font-normal">Hard disks</label>
          </div>
          <div t0Field orientation="horizontal">
            <button t0Checkbox></button>
            <label t0FieldLabel class="font-normal">External disks</label>
          </div>
          <div t0Field orientation="horizontal">
            <button t0Checkbox></button>
            <label t0FieldLabel class="font-normal">CDs, DVDs, and iPods</label>
          </div>
          <div t0Field orientation="horizontal">
            <button t0Checkbox></button>
            <label t0FieldLabel class="font-normal">Connected servers</label>
          </div>
        </div>
      </fieldset>
      <div t0FieldSeparator></div>
      <div t0Field orientation="horizontal">
        <button t0Checkbox defaultChecked></button>
        <div t0FieldContent>
          <label t0FieldLabel>Sync Desktop & Documents folders</label>
          <p t0FieldDescription>
            Your Desktop & Documents folders are being synced with iCloud Drive. You can access them from other devices.
          </p>
        </div>
      </div>
    </div>
  `,
})
export class FieldCheckboxDemo {}
