import { Component, signal } from '@angular/core';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'docs-confirm-morph-demo',
  imports: [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger],
  template: `
    <div class="flex w-full max-w-xs items-center justify-between gap-3 text-sm">
      <p aria-live="polite">{{ drafts() ? drafts() + ' drafts' : 'No drafts' }}</p>
      <div t0ConfirmMorph (confirm)="drafts.set(0)">
        <button t0ConfirmMorphTrigger variant="destructive" [disabled]="drafts() === 0" focusableWhenDisabled>Delete</button>
        <div t0ConfirmMorphActions>
          <span t0ConfirmMorphQuestion>Sure?</span>
          <button t0ConfirmMorphConfirm>Yes</button>
          <button t0ConfirmMorphCancel>No</button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmMorphDemo {
  protected readonly drafts = signal(4);
}
