import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import {
  SwipeAction,
  SwipeActions,
  SwipeActionsContent,
  SwipeActionsGroup,
  type SwipeActionsSide,
} from '@/components/ui/swipe-actions/swipe-actions';

@Component({
  selector: 'docs-swipe-actions-controlled-demo',
  imports: [Button, Item, ItemActions, ItemContent, ItemDescription, ItemTitle, SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup],
  template: `
    <div class="w-full max-w-sm">
      <div t0SwipeActions aria-label="Wi-Fi Office" [(open)]="open">
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Office</div>
              <p t0ItemDescription>{{ joined() ? 'Connected' : 'Not connected' }}</p>
            </div>
            <div t0ItemActions>
              <button t0Button variant="outline" size="sm" (action)="open.set(open() ? null : 'end')">Options</button>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end">
          <button t0SwipeAction [variant]="joined() ? 'destructive' : 'default'" (action)="joined.set(!joined())">
            {{ joined() ? 'Forget' : 'Connect' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class SwipeActionsControlledDemo {
  protected readonly open = signal<SwipeActionsSide | null>(null);
  protected readonly joined = signal(true);
}
