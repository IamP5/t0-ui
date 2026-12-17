import { Component, signal } from '@angular/core';
import { LucideEllipsis, LucideTrash2 } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Item, ItemActions, ItemContent, ItemTitle } from '@/components/ui/item/item';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup } from '@/components/ui/swipe-actions/swipe-actions';
import { PopupLazy } from '@/lib/popup';
import { Presence, presenceList } from '@/lib/presence';

const FILES = ['Budget.xlsx', 'Contract.pdf', 'Logo.svg'];

@Component({
  selector: 'docs-swipe-actions-exit-demo',
  imports: [
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemTitle,
    LucideEllipsis,
    LucideTrash2,
    Menu,
    MenuContent,
    MenuItem,
    MenuTrigger,
    PopupLazy,
    Presence,
    SwipeAction,
    SwipeActions,
    SwipeActionsContent,
    SwipeActionsGroup,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-2">
      <ul class="flex flex-col">
        @for (row of rows(); track row.item) {
          <li
            class="motion-presence motion-fade motion-morph grid grid-rows-[1fr] data-starting-style:grid-rows-[0fr] data-ending-style:grid-rows-[0fr] data-ending-style:has-data-running:delay-[calc(var(--motion-duration-moderate)*var(--motion-speed)*var(--motion-movement))]"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
            (exited)="row.done()"
          >
            <div class="-mx-1 min-h-0 overflow-clip">
              <!-- The space between two rows, and the room for a focus ring. It closes with the row. -->
              <div class="p-1">
                <div t0SwipeActions [attr.aria-label]="row.item">
                  <div t0SwipeActionsContent>
                    <div t0Item variant="outline" size="sm">
                      <div t0ItemContent>
                        <div t0ItemTitle>{{ row.item }}</div>
                      </div>
                      <div t0ItemActions>
                        <ng-container t0Menu>
                          <button t0MenuTrigger variant="ghost" size="icon-sm" [attr.aria-label]="'Actions of ' + row.item"><svg lucideEllipsis /></button>
                          <div t0MenuContent align="end">
                            <div t0MenuItem *t0PopupLazy value="delete" variant="destructive" (select)="remove(row.item)"><svg lucideTrash2 /> Delete</div>
                          </div>
                        </ng-container>
                      </div>
                    </div>
                  </div>
                  <div t0SwipeActionsGroup side="end">
                    <button t0SwipeAction variant="destructive" fullSwipe [attr.aria-label]="'Delete ' + row.item" (action)="remove(row.item)">
                      <svg lucideTrash2 />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </li>
        }
      </ul>
      @if (files().length < 3) {
        <button t0Button variant="ghost" size="sm" class="self-center" (action)="restore()">Restore all files</button>
      }
    </div>
  `,
})
export class SwipeActionsExitDemo {
  protected readonly files = signal<readonly string[]>(FILES);
  protected readonly rows = presenceList(this.files, (file) => file);

  protected remove(file: string): void {
    this.files.update((all) => all.filter((other) => other !== file));
  }

  protected restore(): void {
    this.files.set(FILES);
  }
}
