import { Component, signal } from '@angular/core';
import { LucideCircleExclamationPoint, LucideInfo, LucideX } from '@lucide/angular';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';
import { Presence, presenceList } from '@/lib/presence';

const NOTICES = [
  { id: 'card', title: 'Your card expires this month', text: 'Add a new card to keep your plan.', urgent: true },
  { id: 'invoice', title: 'Your invoice is ready', text: 'We sent a copy to billing@example.com.', urgent: false },
];

@Component({
  selector: 'docs-alert-dismiss-demo',
  imports: [
    Alert,
    AlertAction,
    AlertDescription,
    AlertTitle,
    Button,
    LucideCircleExclamationPoint,
    LucideInfo,
    LucideX,
    Presence,
  ],
  template: `
    <section aria-label="Billing" class="w-full max-w-md outline-none">
      @for (row of rows(); track row.item.id) {
        <div
          class="motion-presence motion-fade motion-morph grid grid-rows-[1fr] data-starting-style:grid-rows-[0fr] data-ending-style:grid-rows-[0fr]"
          [t0Presence]="row.present"
          [presenceEnter]="row.added"
          (exited)="row.done()"
        >
          <div class="min-h-0 overflow-clip">
            <div class="pb-4">
              <div t0Alert [variant]="row.item.urgent ? 'destructive' : 'default'">
                @if (row.item.urgent) {
                  <svg lucideCircleExclamationPoint />
                } @else {
                  <svg lucideInfo />
                }
                <div t0AlertTitle>{{ row.item.title }}</div>
                <div t0AlertDescription>{{ row.item.text }}</div>
                <div t0AlertAction>
                  <button
                    t0Button
                    variant="ghost"
                    size="icon-xs"
                    [attr.aria-label]="'Dismiss: ' + row.item.title"
                    (action)="dismiss(row.item.id)"
                  >
                    <svg lucideX />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
      <p class="text-sm">You are on the Pro plan. It renews on June 1.</p>
      <button t0Button variant="outline" size="sm" class="mt-3" (action)="notices.set(all)">Show the alerts again</button>
    </section>
  `,
})
export class AlertDismissDemo {
  protected readonly all = NOTICES;
  protected readonly notices = signal(NOTICES);
  protected readonly rows = presenceList(this.notices, (notice) => notice.id);

  protected dismiss(id: string) {
    this.notices.update((notices) => notices.filter((notice) => notice.id !== id));
  }
}
