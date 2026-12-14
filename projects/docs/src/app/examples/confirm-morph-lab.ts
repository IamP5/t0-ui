import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'docs-confirm-morph-lab',
  imports: [Button, ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <p aria-live="polite">Last: {{ last() }}</p>

      <div class="flex flex-wrap items-center gap-4">
        @for (variant of variants; track variant) {
          <div t0ConfirmMorph (confirm)="last.set(variant)">
            <button t0ConfirmMorphTrigger [variant]="variant">Ask {{ variant }}</button>
            <div t0ConfirmMorphActions>
              <span t0ConfirmMorphQuestion>Sure about {{ variant }}?</span>
              <button t0ConfirmMorphConfirm [variant]="variant">Yes, {{ variant }}</button>
              <button t0ConfirmMorphCancel>No, not {{ variant }}</button>
            </div>
          </div>
        }
      </div>

      <div t0ConfirmMorph defaultConfirming (confirm)="last.set('open at first')">
        <button t0ConfirmMorphTrigger>Open again</button>
        <div t0ConfirmMorphActions>
          <span t0ConfirmMorphQuestion>Open at first?</span>
          <button t0ConfirmMorphConfirm>Right</button>
          <button t0ConfirmMorphCancel>Wrong</button>
        </div>
      </div>

      <div class="flex items-center gap-4">
        <div t0ConfirmMorph [confirming]="asks()" (beforeConfirmingChange)="last.set($event.reason)" (confirmingChange)="asks.set($event)">
          <button t0ConfirmMorphTrigger>Controlled</button>
          <div t0ConfirmMorphActions>
            <span t0ConfirmMorphQuestion>Held by the app?</span>
            <button t0ConfirmMorphConfirm>It is</button>
            <button t0ConfirmMorphCancel>It is not</button>
          </div>
        </div>
        <button t0Button variant="ghost" (click)="asks.set(!asks())">Turn it</button>
      </div>

      <div class="w-56">
        <div t0ConfirmMorph class="w-full" dir="rtl" lang="ar">
          <button t0ConfirmMorphTrigger>حذف المشروع</button>
          <div t0ConfirmMorphActions>
            <span t0ConfirmMorphQuestion>هل تريد حذف هذا المشروع؟</span>
            <button t0ConfirmMorphConfirm>نعم</button>
            <button t0ConfirmMorphCancel>لا</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmMorphLab {
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive'] as const;
  protected readonly asks = signal(false);
  protected readonly last = signal('nothing yet');
}
