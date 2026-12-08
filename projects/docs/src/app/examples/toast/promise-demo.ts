import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { toast } from '@/components/ui/toast/toast';

// The toast shows in the page's toaster, the one `<div t0Toaster>` near the root of the app.
@Component({
  selector: 'docs-toast-promise-demo',
  imports: [Button],
  template: `<button t0Button variant="outline" (action)="createEvent()">Create Event</button>`,
})
export class ToastPromiseDemo {
  protected createEvent() {
    toast.promise(
      new Promise<{ name: string }>((resolve) => {
        setTimeout(() => resolve({ name: 'Event' }), 2000);
      }),
      {
        loading: 'Creating event…',
        success: (data) => data.name + ' created.',
        error: 'Could not create event.',
      },
    );
  }
}
