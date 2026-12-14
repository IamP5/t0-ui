import { Component, signal } from '@angular/core';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'docs-confirm-morph-demo',
  imports: [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger],
  template: `
    <div class="flex flex-col items-center gap-3 text-sm">
      <div t0ConfirmMorph (confirm)="drafts.set(0)">
        <button t0ConfirmMorphTrigger variant="destructive" [disabled]="drafts() === 0" focusableWhenDisabled>Delete drafts</button>
        <div t0ConfirmMorphActions>
          <span t0ConfirmMorphQuestion>Sure?</span>
          <button t0ConfirmMorphConfirm>Yes</button>
          <button t0ConfirmMorphCancel>No</button>
        </div>
      </div>
      <p class="text-muted-foreground" aria-live="polite">{{ drafts() ? drafts() + ' drafts' : 'No drafts' }}</p>
    </div>
  `,
})
export class ConfirmMorphDemo {
  protected readonly drafts = signal(4);
}
