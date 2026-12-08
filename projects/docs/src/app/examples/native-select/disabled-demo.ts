import { Component } from '@angular/core';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';

@Component({
  selector: 'docs-native-select-disabled-demo',
  imports: [NativeSelect, NativeSelectOption, NativeSelectWrapper],
  template: `
    <div t0NativeSelectWrapper>
      <select t0NativeSelect disabled aria-label="Disabled fruit">
        <option t0NativeSelectOption value="">Disabled</option>
        <option t0NativeSelectOption value="apple">Apple</option>
        <option t0NativeSelectOption value="banana">Banana</option>
        <option t0NativeSelectOption value="blueberry">Blueberry</option>
      </select>
    </div>
  `,
})
export class NativeSelectDisabledDemo {}
