import { Component } from '@angular/core';
import { ActionButton } from '@/components/ui/action-button/action-button';

@Component({
  selector: 'docs-action-button-demo',
  imports: [ActionButton],
  template: `
    <button t0ActionButton arrow pendingLabel="Sending" successLabel="Sent" pendingAnnouncement="Sending" (action)="$event.waitUntil(send())">
      Send invite
    </button>
  `,
})
export class ActionButtonDemo {
  protected send(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 1200));
  }
}
