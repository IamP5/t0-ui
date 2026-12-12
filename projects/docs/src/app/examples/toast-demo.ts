import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { toast } from '@/components/ui/toast/toast';

// The toast shows in the page's toaster, the one `<div t0Toaster>` near the root of the app.
@Component({
  selector: 'docs-toast-demo',
  imports: [Button],
  template: `
    <button t0Button variant="outline" (action)="showToast()">Show Toast</button>
  `,
})
export class ToastDemo {
  protected showToast() {
    toast('Event created', {
      description: 'Sunday, December 3 at 9:00 AM',
      action: { label: 'Undo' },
    });
  }
}
