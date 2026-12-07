import { Component } from '@angular/core';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';

@Component({
  selector: 'docs-native-select-demo',
  imports: [NativeSelect, NativeSelectOption, NativeSelectWrapper],
  template: `
    <div t0NativeSelectWrapper>
      <select t0NativeSelect aria-label="Status">
        <option t0NativeSelectOption value="">Select status</option>
        <option t0NativeSelectOption value="todo">Todo</option>
        <option t0NativeSelectOption value="in-progress">In Progress</option>
        <option t0NativeSelectOption value="done">Done</option>
        <option t0NativeSelectOption value="cancelled">Cancelled</option>
      </select>
    </div>
  `,
})
export class NativeSelectDemo {}
