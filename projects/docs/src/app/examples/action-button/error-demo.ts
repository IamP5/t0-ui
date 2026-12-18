import { Component, signal } from '@angular/core';
import { ActionButton } from '@/components/ui/action-button/action-button';

@Component({
  selector: 'docs-action-button-error-demo',
  imports: [ActionButton],
  template: `
    <div class="flex flex-col items-center gap-3">
      <button t0ActionButton variant="outline" pendingLabel="Syncing" successLabel="Synced" (action)="$event.waitUntil(sync())" (actionError)="failed.set(true)">
        Sync now
      </button>
      <p aria-live="polite" class="text-sm text-muted-foreground">{{ failed() ? 'The server did not answer. Try again.' : '' }}</p>
    </div>
  `,
})
export class ActionButtonErrorDemo {
  protected readonly failed = signal(false);

  protected sync(): Promise<void> {
    this.failed.set(false);
    return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1200));
  }
}
