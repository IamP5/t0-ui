import { Component } from '@angular/core';
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
  NativeSelectWrapper,
} from '@/components/ui/native-select/native-select';

@Component({
  selector: 'docs-native-select-groups-demo',
  imports: [NativeSelect, NativeSelectOptGroup, NativeSelectOption, NativeSelectWrapper],
  template: `
    <div t0NativeSelectWrapper>
      <select t0NativeSelect aria-label="Department">
        <option t0NativeSelectOption value="">Select department</option>
        <optgroup t0NativeSelectOptGroup label="Engineering">
          <option t0NativeSelectOption value="frontend">Frontend</option>
          <option t0NativeSelectOption value="backend">Backend</option>
          <option t0NativeSelectOption value="devops">DevOps</option>
        </optgroup>
        <optgroup t0NativeSelectOptGroup label="Sales">
          <option t0NativeSelectOption value="sales-rep">Sales Rep</option>
          <option t0NativeSelectOption value="account-manager">Account Manager</option>
          <option t0NativeSelectOption value="sales-director">Sales Director</option>
        </optgroup>
        <optgroup t0NativeSelectOptGroup label="Operations">
          <option t0NativeSelectOption value="support">Customer Support</option>
          <option t0NativeSelectOption value="product-manager">Product Manager</option>
          <option t0NativeSelectOption value="ops-manager">Operations Manager</option>
        </optgroup>
      </select>
    </div>
  `,
})
export class NativeSelectGroupsDemo {}
