import { Component, signal } from '@angular/core';
import { LucideArchive, LucideTrash2 } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import {
  SwipeAction,
  SwipeActions,
  SwipeActionsContent,
  SwipeActionsGroup,
  type SwipeActionsSide,
} from '@/components/ui/swipe-actions/swipe-actions';

@Component({
  selector: 'docs-swipe-actions-lab',
  imports: [
    Button,
    Item,
    ItemContent,
    ItemDescription,
    ItemTitle,
    LucideArchive,
    LucideTrash2,
    SwipeAction,
    SwipeActions,
    SwipeActionsContent,
    SwipeActionsGroup,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4">
      <div t0SwipeActions aria-label="Closed row">
        <div t0SwipeActionsGroup side="start"><button t0SwipeAction fullSwipe>Pin closed</button></div>
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Closed</div>
              <p t0ItemDescription>Swipe it, or use the arrow keys</p>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end"><button t0SwipeAction variant="destructive" fullSwipe>Delete closed</button></div>
      </div>

      <div t0SwipeActions aria-label="Row open at the start" defaultOpen="start">
        <div t0SwipeActionsGroup side="start"><button t0SwipeAction variant="default" fullSwipe>Reply</button></div>
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Start actions</div>
              <p t0ItemDescription>Shown when the page loads</p>
            </div>
          </div>
        </div>
      </div>

      <div t0SwipeActions aria-label="Row open at the end" defaultOpen="end">
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>End actions</div>
              <p t0ItemDescription>One of them runs on a full swipe</p>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end">
          <button t0SwipeAction size="icon" aria-label="Archive this row"><svg lucideArchive /></button>
          <button t0SwipeAction variant="destructive" size="icon" fullSwipe aria-label="Remove this row"><svg lucideTrash2 /></button>
        </div>
      </div>

      <div t0SwipeActions aria-label="Row with every look" defaultOpen="end">
        <div t0SwipeActionsContent>
          <div t0Item variant="muted">
            <div t0ItemContent>
              <div t0ItemTitle>Looks</div>
              <p t0ItemDescription>Any variant of a button</p>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end">
          <button t0SwipeAction size="sm" variant="outline">Outline</button>
          <button t0SwipeAction size="sm" variant="ghost">Ghost</button>
          <button t0SwipeAction size="sm" disabled>Off</button>
        </div>
      </div>

      <div t0SwipeActions aria-label="Row with icons and texts" haptics>
        <div t0SwipeActionsGroup side="start">
          <button t0SwipeAction><svg lucideArchive data-icon="inline-start" /> Store</button>
        </div>
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Icon and text</div>
              <p t0ItemDescription>They come in with the distance</p>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end">
          <button t0SwipeAction><svg lucideArchive data-icon="inline-start" /> Keep</button>
          <button t0SwipeAction variant="destructive" fullSwipe><svg lucideTrash2 data-icon="inline-start" /> Drop</button>
        </div>
      </div>

      <div t0SwipeActions aria-label="Disabled row" disabled>
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Disabled</div>
              <p t0ItemDescription>It does not move</p>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end"><button t0SwipeAction>Never shown</button></div>
      </div>

      <div t0SwipeActions aria-label="Controlled row" [open]="open()" (openChange)="open.set($event)">
        <div t0SwipeActionsGroup side="start"><button t0SwipeAction>Star controlled</button></div>
        <div t0SwipeActionsContent>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Controlled</div>
              <p t0ItemDescription>Open: {{ open() ?? 'none' }}</p>
            </div>
          </div>
        </div>
        <div t0SwipeActionsGroup side="end"><button t0SwipeAction>Mute controlled</button></div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button t0Button variant="outline" size="sm" (action)="open.set('start')">Show the start</button>
        <button t0Button variant="outline" size="sm" (action)="open.set('end')">Show the end</button>
        <button t0Button variant="outline" size="sm" (action)="open.set(null)">Close it</button>
      </div>
    </div>
  `,
})
export class SwipeActionsLab {
  protected readonly open = signal<SwipeActionsSide | null>(null);
}
