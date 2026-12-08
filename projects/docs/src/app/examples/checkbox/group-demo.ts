import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field/field';

@Component({
  selector: 'docs-checkbox-group-demo',
  imports: [Checkbox, Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet],
  template: `
    <fieldset t0FieldSet>
      <legend t0FieldLegend variant="label">Show these items on the desktop:</legend>
      <p t0FieldDescription>Select the items you want to show on the desktop.</p>
      <div t0FieldGroup class="gap-3">
        @for (item of items; track item.name) {
          <div t0Field orientation="horizontal">
            <button t0Checkbox [name]="item.name" [defaultChecked]="item.checked"></button>
            <label t0FieldLabel class="font-normal">{{ item.label }}</label>
          </div>
        }
      </div>
    </fieldset>
  `,
})
export class CheckboxGroupDemo {
  protected readonly items = [
    { name: 'finder-pref-hard-disks', label: 'Hard disks', checked: true },
    { name: 'finder-pref-external-disks', label: 'External disks', checked: true },
    { name: 'finder-pref-cds-dvds', label: 'CDs, DVDs, and iPods', checked: false },
    { name: 'finder-pref-connected-servers', label: 'Connected servers', checked: false },
  ] as const;
}
