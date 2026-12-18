import { Component } from '@angular/core';
import { ActionButton } from '@/components/ui/action-button/action-button';

@Component({
  selector: 'docs-action-button-keep-demo',
  imports: [ActionButton],
  template: `
    <button t0ActionButton variant="secondary" resetAfter="0" pendingLabel="Installing" successLabel="Installed" (action)="$event.waitUntil(install())">
      Install
    </button>
  `,
})
export class ActionButtonKeepDemo {
  protected install(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }
}
