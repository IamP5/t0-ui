import { Component, signal } from '@angular/core';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-action-swap-stable-demo',
  imports: [ActionSwap, ActionSwapItem, Button],
  template: `
    <div class="flex items-center gap-3 text-sm">
      <span class="font-medium">Ada Lovelace</span>
      <button t0Button size="sm" [variant]="following() ? 'outline' : 'default'" (action)="following.set(!following())">
        <span t0ActionSwap stable [value]="following() ? 'unfollow' : 'follow'">
          <span t0ActionSwapItem value="follow">Follow</span>
          <span t0ActionSwapItem value="unfollow">Unfollow</span>
        </span>
      </button>
    </div>
  `,
})
export class ActionSwapStableDemo {
  protected readonly following = signal(false);
}
