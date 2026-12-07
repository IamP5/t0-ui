import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Toaster, toast } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-toast-demo',
  imports: [Button, Toaster],
  template: `
    <button t0Button variant="outline" (action)="showToast()">Show Toast</button>
    <div t0Toaster></div>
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
