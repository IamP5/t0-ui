import { Component } from '@angular/core';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-variants-demo',
  imports: [HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-4">
      <div t0HoldToConfirm><span t0HoldToConfirmProgress></span> Hold to delete</div>
      <div t0HoldToConfirm variant="secondary"><span t0HoldToConfirmProgress></span> Hold to archive</div>
      <div t0HoldToConfirm variant="outline"><span t0HoldToConfirmProgress></span> Hold to publish</div>
    </div>
  `,
})
export class HoldToConfirmVariantsDemo {}
