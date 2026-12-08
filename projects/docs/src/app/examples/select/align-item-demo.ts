import { Component, signal } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-select-align-item-demo',
  imports: [
    Field,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Switch,
  ],
  template: `
    <div t0FieldGroup class="w-full max-w-xs">
      <div t0Field orientation="horizontal">
        <div t0FieldContent>
          <label t0FieldLabel>Align Item</label>
          <p t0FieldDescription>Toggle to align the item with the trigger.</p>
        </div>
        <button t0Switch id="align-item" [(checked)]="aligned"></button>
      </div>
      <div t0Field>
        <ng-container t0Select defaultValue="banana" placeholder="Select a fruit">
          <button t0SelectTrigger aria-label="Fruit">
            <span t0SelectValue></span>
          </button>
          <div t0SelectContent [alignItemWithTrigger]="aligned()">
            <div t0SelectGroup>
              @for (fruit of fruits; track fruit.value) {
                <div t0SelectItem [value]="fruit.value">{{ fruit.label }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class SelectAlignItemDemo {
  protected readonly aligned = signal(true);
  protected readonly fruits = [
    { label: 'Select a fruit', value: null },
    { label: 'Apple', value: 'apple' },
    { label: 'Banana', value: 'banana' },
    { label: 'Blueberry', value: 'blueberry' },
    { label: 'Grapes', value: 'grapes' },
    { label: 'Pineapple', value: 'pineapple' },
  ];
}
