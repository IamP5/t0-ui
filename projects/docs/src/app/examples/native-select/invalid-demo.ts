import { Component } from '@angular/core';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';

@Component({
  selector: 'docs-native-select-invalid-demo',
  imports: [NativeSelect, NativeSelectOption, NativeSelectWrapper],
  template: `
    <div t0NativeSelectWrapper>
      <select t0NativeSelect aria-invalid="true" aria-label="Fruit with an error">
        <option t0NativeSelectOption value="">Error state</option>
        <option t0NativeSelectOption value="apple">Apple</option>
        <option t0NativeSelectOption value="banana">Banana</option>
        <option t0NativeSelectOption value="blueberry">Blueberry</option>
      </select>
    </div>
  `,
})
export class NativeSelectInvalidDemo {}
