import { Component, DestroyRef, inject } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-toast-lab',
  imports: [Button, Toaster],
  template: `
    <div class="flex flex-wrap gap-2">
      <button t0Button variant="outline" (action)="queue('Event created')">Default</button>
      <button t0Button variant="outline" (action)="queue.success('Changes saved')">Success</button>
      <button t0Button variant="outline" (action)="queue.info('A new version is available')">Info</button>
      <button t0Button variant="outline" (action)="queue.warning('Storage is almost full')">Warning</button>
      <button t0Button variant="outline" (action)="queue.error('The changes were not saved')">Error</button>
      <button t0Button variant="outline" (action)="queue.loading('Uploading photos')">Loading</button>
      <button t0Button variant="outline" (action)="upload()">Promise</button>
      <button t0Button variant="outline" (action)="queue.dismiss()">Dismiss all</button>
    </div>
    <div t0Toaster [toaster]="queue" aria-label="Lab messages"></div>
  `,
})
export class ToastLab {
  protected readonly queue = createToaster();

  constructor() {
    // One toast that stays, so the page shows a toast before any button is pressed.
    this.queue('Message archived', {
      description: 'This one stays until you close it.',
      duration: Infinity,
      action: { label: 'Restore' },
    });
    inject(DestroyRef).onDestroy(() => this.queue.dismiss());
  }

  protected upload() {
    this.queue.promise(new Promise((resolve) => setTimeout(resolve, 2000)), {
      loading: 'Building the report',
      success: 'Report ready',
      error: 'The report was not built',
    });
  }
}
