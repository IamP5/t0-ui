import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';

@Component({
  selector: 'docs-field-select-demo',
  imports: [Field, FieldDescription, FieldLabel, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue],
  template: `
    <div t0Field class="w-full max-w-xs">
      <label t0FieldLabel>Department</label>
      <ng-container t0Select placeholder="Choose department">
        <button t0SelectTrigger><span t0SelectValue></span></button>
        <div t0SelectContent>
          <div t0SelectGroup>
            @for (item of items; track item.value) {
              <div t0SelectItem [value]="item.value">{{ item.label }}</div>
            }
          </div>
        </div>
      </ng-container>
      <p t0FieldDescription>Select your department or area of work.</p>
    </div>
  `,
})
export class FieldSelectDemo {
  protected readonly items = [
    { label: 'Choose department', value: null },
    { label: 'Engineering', value: 'engineering' },
    { label: 'Design', value: 'design' },
    { label: 'Marketing', value: 'marketing' },
    { label: 'Sales', value: 'sales' },
    { label: 'Customer Support', value: 'support' },
    { label: 'Human Resources', value: 'hr' },
    { label: 'Finance', value: 'finance' },
    { label: 'Operations', value: 'operations' },
  ];
}
