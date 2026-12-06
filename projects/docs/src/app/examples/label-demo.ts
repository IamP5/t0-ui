import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Label } from '@/components/ui/label/label';

@Component({
  selector: 'docs-label-demo',
  imports: [Checkbox, Label],
  template: `
    <label t0Label>
      <button t0Checkbox></button>
      Accept terms and conditions
    </label>
  `,
})
export class LabelDemo {}
