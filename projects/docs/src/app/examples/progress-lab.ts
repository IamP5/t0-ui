import { Component } from '@angular/core';
import type { GaugeLabelDetails } from '@ui-sdk/angular/progress';
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress/progress';

@Component({
  selector: 'docs-progress-lab',
  imports: [Progress, ProgressLabel, ProgressValue],
  template: `
    <div class="flex max-w-sm flex-col gap-6">
      <div t0Progress [value]="0">
        <span t0ProgressLabel>Queued export</span>
        <span t0ProgressValue></span>
      </div>
      <div t0Progress [value]="40">
        <span t0ProgressLabel>Uploading photos</span>
        <span t0ProgressValue></span>
      </div>
      <div t0Progress [value]="100">
        <span t0ProgressLabel>Finished import</span>
        <span t0ProgressValue></span>
      </div>
      <div t0Progress [value]="null">
        <span t0ProgressLabel>Connecting to server</span>
      </div>
      <div t0Progress [value]="66" aria-label="Unlabeled bar"></div>
      <div t0Progress [value]="3" [min]="1" [max]="5">
        <span t0ProgressLabel>Account setup, step 3 of 5</span>
        <span t0ProgressValue></span>
      </div>
      <div t0Progress [value]="120" [max]="250" [format]="gigabytes">
        <span t0ProgressLabel>Download</span>
        <span t0ProgressValue></span>
      </div>
      <div t0Progress [value]="45" [max]="60" [format]="minutesLeft">
        <span t0ProgressLabel>Backup</span>
        <span t0ProgressValue></span>
      </div>
      <div t0Progress [value]="87.5" [format]="precise" locale="de-DE">
        <span t0ProgressLabel>Synchronisierung</span>
        <span t0ProgressValue></span>
      </div>
      <div t0Progress [value]="3" [max]="12" [getValueLabel]="files">
        <span t0ProgressLabel>Copying files</span>
        <span t0ProgressValue>3 of 12</span>
      </div>
      <div t0Progress [value]="72" class="gap-1">
        <span t0ProgressLabel class="text-xs">Storage almost full</span>
        <span t0ProgressValue class="text-xs text-foreground"></span>
      </div>
    </div>
  `,
})
export class ProgressLab {
  protected readonly gigabytes = { style: 'unit', unit: 'gigabyte' } as const;
  protected readonly precise = { style: 'percent', maximumFractionDigits: 1 } as const;
  protected readonly minutesLeft = (minutes: number) => `${60 - minutes} min left`;
  protected readonly files = (value: number | null, details: GaugeLabelDetails<number | null>) =>
    `${value} of ${details.max} files`;
}
