import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { toast } from '@/components/ui/toast/toast';

// The toasts show in the page's toaster, the one `<div t0Toaster>` near the root of the app.
@Component({
  selector: 'docs-toast-types-demo',
  imports: [Button],
  template: `
    <div class="flex flex-wrap gap-2">
      <button t0Button variant="outline" (action)="toast({ description: 'Event has been created.' })">Default</button>
      <button t0Button variant="outline" (action)="toast.success({ description: 'Event has been created.' })">
        Success
      </button>
      <button t0Button variant="outline" (action)="toast.info({ description: 'Arrive 10 minutes before the event.' })">
        Info
      </button>
      <button
        t0Button
        variant="outline"
        (action)="toast.warning({ description: 'The event cannot start before 8:00 AM.' })"
      >
        Warning
      </button>
      <button t0Button variant="outline" (action)="toast.error({ description: 'The event could not be created.' })">
        Error
      </button>
    </div>
  `,
})
export class ToastTypesDemo {
  protected readonly toast = toast;
}
