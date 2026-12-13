import { Component, computed, signal } from '@angular/core';
import { LucideCloudCheck, LucideCloudOff } from '@lucide/angular';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-action-swap-status-demo',
  imports: [ActionSwap, ActionSwapItem, Button, LucideCloudCheck, LucideCloudOff, Spinner],
  template: `
    <div class="flex flex-col items-center gap-4">
      <p aria-live="polite" class="text-sm text-muted-foreground">
        <span t0ActionSwap [value]="status()">
          <span t0ActionSwapItem value="saved"><svg lucideCloudCheck class="size-4" /> All changes saved</span>
          <span t0ActionSwapItem value="saving"><svg t0Spinner aria-hidden="true" /> Saving</span>
          <span t0ActionSwapItem value="offline"><svg lucideCloudOff class="size-4" /> You are offline</span>
        </span>
      </p>
      <button t0Button variant="outline" size="sm" (action)="step.set(step() + 1)">Next status</button>
    </div>
  `,
})
export class ActionSwapStatusDemo {
  protected readonly step = signal(0);
  protected readonly status = computed(() => ['saved', 'saving', 'offline'][this.step() % 3]!);
}
