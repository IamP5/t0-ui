import { Component } from '@angular/core';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-disabled-demo',
  imports: [HoldToConfirm, HoldToConfirmProgress],
  template: `<div t0HoldToConfirm disabled><span t0HoldToConfirmProgress></span> Hold to delete</div>`,
})
export class HoldToConfirmDisabledDemo {}
