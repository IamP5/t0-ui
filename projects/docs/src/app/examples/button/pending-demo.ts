import { Component } from '@angular/core';
import { LucideDownload } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-button-pending-demo',
  imports: [Button, LucideDownload, Spinner],
  template: `
    <div class="flex gap-2">
      <button t0Button pendingAnnouncement="Saving" (action)="$event.waitUntil(request())">
        <span class="motion-swap">
          <span data-show="idle">Save changes</span>
          <span data-show="pending">Saving…</span>
        </span>
      </button>
      <button t0Button variant="outline" pendingAnnouncement="Downloading" (action)="$event.waitUntil(request())">
        <span class="motion-swap" data-icon="inline-start">
          <svg lucideDownload data-show="idle" />
          <svg t0Spinner data-show="pending" aria-hidden="true" />
        </span>
        Download
      </button>
    </div>
  `,
})
export class ButtonPendingDemo {
  // Your request goes here.
  protected request(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }
}
