import { Component } from '@angular/core';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-sizes-demo',
  imports: [HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-4">
      <div t0HoldToConfirm size="xs"><span t0HoldToConfirmProgress></span> Hold to remove tag</div>
      <div t0HoldToConfirm size="sm"><span t0HoldToConfirmProgress></span> Hold to remove file</div>
      <div t0HoldToConfirm><span t0HoldToConfirmProgress></span> Hold to remove member</div>
      <div t0HoldToConfirm size="lg"><span t0HoldToConfirmProgress></span> Hold to remove team</div>
    </div>
  `,
})
export class HoldToConfirmSizesDemo {}
