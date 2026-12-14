import { Component } from '@angular/core';
import { LucideChevronLeft } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup } from '@/components/ui/swipe-actions/swipe-actions';

@Component({
  selector: 'docs-swipe-actions-text-demo',
  imports: [
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemTitle,
    LucideChevronLeft,
    SwipeAction,
    SwipeActions,
    SwipeActionsContent,
    SwipeActionsGroup,
  ],
  template: `
    <div class="w-full max-w-sm">
      <div t0SwipeActions #row="t0SwipeActions" aria-label="Design system call">
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Design system call</div>
              <p t0ItemDescription>Tomorrow at 10:00</p>
            </div>
            <div t0ItemActions>
              <button t0Button variant="ghost" size="icon-sm" aria-label="Show the actions of the call" (action)="row.show('end', { focus: true })">
                <svg lucideChevronLeft class="rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end">
          <button t0SwipeAction variant="outline">Edit</button>
          <button t0SwipeAction>Snooze</button>
          <button t0SwipeAction variant="destructive">Cancel</button>
        </div>
      </div>
    </div>
  `,
})
export class SwipeActionsTextDemo {}
