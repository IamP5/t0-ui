import { Component, signal } from '@angular/core';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-ring-demo',
  imports: [HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div class="flex flex-col items-center gap-3 text-sm">
      <div t0HoldToConfirm variant="outline" confirmLabel="Sign out" question="Sign out on every device?" (confirm)="devices.set(1)">
        <span t0HoldToConfirmProgress variant="ring" data-icon="inline-start"></span>
        Hold to sign out everywhere
      </div>
      <p class="text-muted-foreground" aria-live="polite">Signed in on {{ devices() }} {{ devices() === 1 ? 'device' : 'devices' }}</p>
    </div>
  `,
})
export class HoldToConfirmRingDemo {
  protected readonly devices = signal(4);
}
