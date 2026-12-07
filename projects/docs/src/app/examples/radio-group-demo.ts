import { Component } from '@angular/core';
import { Label } from '@/components/ui/label/label';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-radio-group-demo',
  imports: [Label, Radio, RadioGroup],
  template: `
    <div t0RadioGroup aria-label="Density" defaultValue="comfortable" class="w-fit">
      <div class="flex items-center gap-3">
        <button t0Radio value="default" id="density-default"></button>
        <label t0Label for="density-default">Default</label>
      </div>
      <div class="flex items-center gap-3">
        <button t0Radio value="comfortable" id="density-comfortable"></button>
        <label t0Label for="density-comfortable">Comfortable</label>
      </div>
      <div class="flex items-center gap-3">
        <button t0Radio value="compact" id="density-compact"></button>
        <label t0Label for="density-compact">Compact</label>
      </div>
    </div>
  `,
})
export class RadioGroupDemo {}
