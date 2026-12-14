import { Component } from '@angular/core';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'docs-confirm-morph-timeout-demo',
  imports: [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger],
  template: `
    <div t0ConfirmMorph [timeout]="5000">
      <button t0ConfirmMorphTrigger>Stop the timer</button>
      <div t0ConfirmMorphActions>
        <span t0ConfirmMorphQuestion>Stop it?</span>
        <button t0ConfirmMorphConfirm variant="default">Stop</button>
        <button t0ConfirmMorphCancel>Go on</button>
      </div>
    </div>
  `,
})
export class ConfirmMorphTimeoutDemo {}
