import { Component } from '@angular/core';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'docs-confirm-morph-full-width-demo',
  imports: [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger],
  template: `
    <div class="w-full max-w-sm">
      <div t0ConfirmMorph class="w-full">
        <button t0ConfirmMorphTrigger>Sign out of this workspace</button>
        <div t0ConfirmMorphActions>
          <span t0ConfirmMorphQuestion>Sign out now?</span>
          <button t0ConfirmMorphConfirm>Sign out</button>
          <button t0ConfirmMorphCancel>Stay</button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmMorphFullWidthDemo {}
