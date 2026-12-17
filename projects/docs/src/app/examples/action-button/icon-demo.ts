import { Component } from '@angular/core';
import { ActionButton } from '@/components/ui/action-button/action-button';

@Component({
  selector: 'docs-action-button-icon-demo',
  imports: [ActionButton],
  template: `
    <button t0ActionButton size="icon" arrow aria-label="Send message" successLabel="Message sent" (action)="$event.waitUntil(send())"></button>
  `,
})
export class ActionButtonIconDemo {
  protected send(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
