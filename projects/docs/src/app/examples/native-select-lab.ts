import { Component } from '@angular/core';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
  NativeSelectWrapper,
} from '@/components/ui/native-select/native-select';

@Component({
  selector: 'docs-native-select-lab',
  imports: [
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
    NativeSelect,
    NativeSelectOptGroup,
    NativeSelectOption,
    NativeSelectWrapper,
  ],
  template: `
    <div class="mx-auto grid max-w-sm gap-4">
      <div t0NativeSelectWrapper>
        <select t0NativeSelect aria-label="Priority">
          <option t0NativeSelectOption value="low">Low</option>
          <option t0NativeSelectOption value="medium">Medium</option>
          <option t0NativeSelectOption value="high">High</option>
        </select>
      </div>
      <div t0NativeSelectWrapper size="sm">
        <select t0NativeSelect aria-label="Density" defaultValue="compact">
          <option t0NativeSelectOption value="comfortable">Comfortable</option>
          <option t0NativeSelectOption value="compact">Compact</option>
        </select>
      </div>
      <div t0NativeSelectWrapper>
        <select t0NativeSelect disabled aria-label="Region">
          <option t0NativeSelectOption value="eu">Europe</option>
          <option t0NativeSelectOption value="us">United States</option>
        </select>
      </div>
      <div t0NativeSelectWrapper class="w-full">
        <select t0NativeSelect aria-label="Timezone">
          <optgroup t0NativeSelectOptGroup label="Americas">
            <option t0NativeSelectOption value="est">Eastern Time</option>
            <option t0NativeSelectOption value="pst">Pacific Time</option>
          </optgroup>
          <optgroup t0NativeSelectOptGroup label="Europe">
            <option t0NativeSelectOption value="gmt">Greenwich Mean Time</option>
            <option t0NativeSelectOption value="cet" disabled>Central European Time</option>
          </optgroup>
        </select>
      </div>
      <div t0Field>
        <label t0FieldLabel>Department</label>
        <div t0NativeSelectWrapper>
          <select t0NativeSelect>
            <option t0NativeSelectOption value="design">Design</option>
            <option t0NativeSelectOption value="engineering">Engineering</option>
          </select>
        </div>
        <p t0FieldDescription>Decides who reviews the request.</p>
      </div>
      <div t0Field [invalid]="true">
        <label t0FieldLabel>Billing plan</label>
        <div t0NativeSelectWrapper>
          <select t0NativeSelect>
            <option t0NativeSelectOption value="">Choose one</option>
            <option t0NativeSelectOption value="pro">Pro</option>
          </select>
        </div>
        <p t0FieldError [match]="true">Choose a plan to continue.</p>
      </div>
    </div>
  `,
})
export class NativeSelectLab {}
