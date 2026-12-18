import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-done-demo',
  imports: [Button, HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div class="flex flex-col items-center gap-3">
      <div t0HoldToConfirm variant="secondary" confirmedLabel="Published" haptics [(confirmed)]="published">
        <span t0HoldToConfirmProgress></span>
        Hold to publish the page
      </div>
      <button t0Button variant="link" size="sm" [disabled]="!published()" (action)="published.set(false)">Take it back</button>
    </div>
  `,
})
export class HoldToConfirmDoneDemo {
  protected readonly published = signal(false);
}
