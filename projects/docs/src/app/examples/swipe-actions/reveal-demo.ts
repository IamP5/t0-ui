import { Component, signal } from '@angular/core';
import { LucideArchive, LucideBellOff, LucidePin } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup } from '@/components/ui/swipe-actions/swipe-actions';

@Component({
  selector: 'docs-swipe-actions-reveal-demo',
  imports: [
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemTitle,
    LucideArchive,
    LucideBellOff,
    LucidePin,
    SwipeAction,
    SwipeActions,
    SwipeActionsContent,
    SwipeActionsGroup,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-3 text-sm">
      <div t0SwipeActions #row="t0SwipeActions" aria-label="Release notes" haptics>
        <div t0SwipeActionsGroup side="start">
          <button t0SwipeAction variant="default" fullSwipe (action)="last.set('Pinned')"><svg lucidePin data-icon="inline-start" /> Pin</button>
        </div>
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Release notes</div>
              <p t0ItemDescription>Drag slowly, then flick</p>
            </div>
            <div t0ItemActions>
              <button t0Button variant="ghost" size="sm" (action)="row.show('end', { focus: true })">Actions</button>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end">
          <button t0SwipeAction (action)="last.set('Muted')"><svg lucideBellOff data-icon="inline-start" /> Mute</button>
          <button t0SwipeAction variant="default" fullSwipe (action)="last.set('Archived')"><svg lucideArchive data-icon="inline-start" /> Archive</button>
        </div>
      </div>
      <p class="text-center text-muted-foreground" aria-live="polite">Last action: {{ last() }}</p>
    </div>
  `,
})
export class SwipeActionsRevealDemo {
  protected readonly last = signal('none');
}
