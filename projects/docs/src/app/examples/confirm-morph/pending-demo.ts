import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-confirm-morph-pending-demo',
  imports: [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger, Spinner],
  template: `
    <div class="flex w-full max-w-sm items-center justify-between gap-3 text-sm">
      Draft
      <div t0ConfirmMorph (confirm)="publish()">
        <button t0ConfirmMorphTrigger variant="default" [disabled]="publishing()" focusableWhenDisabled>
          @if (publishing()) {
            <svg t0Spinner data-icon="inline-start"></svg>
            Publishing
          } @else {
            Publish
          }
        </button>
        <div t0ConfirmMorphActions>
          <span t0ConfirmMorphQuestion>To everyone?</span>
          <button t0ConfirmMorphConfirm variant="default">Yes</button>
          <button t0ConfirmMorphCancel>Not yet</button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmMorphPendingDemo {
  protected readonly publishing = signal(false);
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected publish(): void {
    this.publishing.set(true);
    this.#timer = setTimeout(() => this.publishing.set(false), 2000);
  }
}
