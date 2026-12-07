import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Label } from '@/components/ui/label/label';

@Component({
  selector: 'docs-label-demo',
  imports: [Checkbox, Label],
  template: `
    <div class="flex gap-2">
      <button t0Checkbox id="terms"></button>
      <label t0Label for="terms">Accept terms and conditions</label>
    </div>
  `,
})
export class LabelDemo {}
