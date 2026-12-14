import { Component } from '@angular/core';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-duration-demo',
  imports: [HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-4">
      <div t0HoldToConfirm variant="outline" [duration]="500"><span t0HoldToConfirmProgress></span> Hold to clear the draft</div>
      <div t0HoldToConfirm [duration]="2000"><span t0HoldToConfirmProgress></span> Hold to close the account</div>
    </div>
  `,
})
export class HoldToConfirmDurationDemo {}
