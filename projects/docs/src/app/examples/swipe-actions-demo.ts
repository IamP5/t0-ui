import { Component, computed, signal } from '@angular/core';
import { LucideArchive, LucideEllipsis, LucideMailOpen, LucideTrash2 } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup } from '@/components/ui/swipe-actions/swipe-actions';
import { PopupLazy } from '@/lib/popup';
import { Presence, presenceList } from '@/lib/presence';

@Component({
  selector: 'docs-swipe-actions-demo',
  imports: [
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemTitle,
    LucideArchive,
    LucideEllipsis,
    LucideMailOpen,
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
        @for (row of rows(); track row.item.id) {
          @let mail = row.item;
          <li
            class="motion-presence motion-fade motion-morph grid grid-rows-[1fr] data-starting-style:grid-rows-[0fr] data-ending-style:grid-rows-[0fr] data-ending-style:has-data-running:delay-[calc(var(--motion-duration-moderate)*var(--motion-speed)*var(--motion-movement))]"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
            (exited)="row.done()"
          >
            <div class="-mx-1 min-h-0 overflow-clip">
              <!-- The space between two rows, and the room for a focus ring. It closes with the row. -->
              <div class="p-1">
                <div t0SwipeActions haptics [attr.aria-label]="'Message from ' + mail.from" [defaultOpen]="$first && hint() ? 'end' : null">
                  <div t0SwipeActionsGroup side="start">
                    <button t0SwipeAction variant="default" fullSwipe [attr.aria-label]="'Mark ' + mail.from + ' as ' + next(mail)" (action)="toggle(mail.id)">
                      <svg lucideMailOpen />
                    </button>
                  </div>
                  <div t0SwipeActionsContent>
                    <div t0Item variant="outline">
                      <div t0ItemContent>
                        <div t0ItemTitle>
                          {{ mail.from }}
                          @if (mail.unread) {
                            <span class="size-2 rounded-full bg-primary"><span class="sr-only">Unread</span></span>
                          }
                        </div>
                        <p t0ItemDescription>{{ mail.subject }}</p>
                      </div>
                      <div t0ItemActions>
                        <ng-container t0Menu>
                          <button t0MenuTrigger variant="ghost" size="icon-sm" [attr.aria-label]="'Actions for ' + mail.from"><svg lucideEllipsis /></button>
                          <div t0MenuContent align="end" class="w-40">
                            <ng-container *t0PopupLazy>
                              <div t0MenuItem value="read" (select)="toggle(mail.id)"><svg lucideMailOpen /> Mark as {{ next(mail) }}</div>
                              <div t0MenuItem value="archive" (select)="remove(mail.id)"><svg lucideArchive /> Archive</div>
                              <div t0MenuItem value="delete" variant="destructive" (select)="remove(mail.id)"><svg lucideTrash2 /> Delete</div>
                            </ng-container>
                          </div>
                        </ng-container>
                      </div>
                    </div>
                  </div>
                  <div t0SwipeActionsGroup side="end">
                    <button t0SwipeAction [attr.aria-label]="'Archive ' + mail.from" (action)="remove(mail.id)"><svg lucideArchive /></button>
                    <button t0SwipeAction variant="destructive" fullSwipe [attr.aria-label]="'Delete ' + mail.from" (action)="remove(mail.id)">
                      <svg lucideTrash2 />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </li>
        }
      </ul>
      @if (gone().length) {
        <button t0Button variant="ghost" size="sm" class="self-center" (action)="gone.set([])">Restore {{ gone().length }}</button>
      }
    </div>
  `,
})
export class SwipeActionsDemo {
  private readonly mails = signal([
    { id: 1, from: 'Olivia Martin', subject: 'The invoice for March is ready', unread: true },
    { id: 2, from: 'Jackson Lee', subject: 'Notes from the design review', unread: false },
    { id: 3, from: 'Sofia Davis', subject: 'Are you free on Thursday?', unread: true },
  ]);
  protected readonly gone = signal<readonly number[]>([]);
  protected readonly rows = presenceList(
    computed(() => this.mails().filter(({ id }) => !this.gone().includes(id))),
    (mail) => mail.id,
  );
  /** The first row starts open, to show what is behind a row. One that comes back is closed. */
  protected readonly hint = signal(true);

  protected next(mail: { unread: boolean }): string {
    return mail.unread ? 'read' : 'unread';
  }

  protected toggle(id: number): void {
    this.mails.update((all) => all.map((mail) => (mail.id === id ? { ...mail, unread: !mail.unread } : mail)));
  }

  protected remove(id: number): void {
    this.hint.set(false);
    this.gone.update((all) => [...all, id]);
  }
}
