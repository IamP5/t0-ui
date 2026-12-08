import { Component } from '@angular/core';
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress/progress';

@Component({
  selector: 'docs-progress-label-demo',
  imports: [Progress, ProgressLabel, ProgressValue],
  template: `
    <div t0Progress [value]="56" class="w-full max-w-sm">
      <span t0ProgressLabel>Upload progress</span>
      <span t0ProgressValue></span>
    </div>
  `,
})
export class ProgressLabelDemo {}
