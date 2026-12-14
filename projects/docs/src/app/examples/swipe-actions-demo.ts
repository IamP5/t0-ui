import { Component, computed, signal } from '@angular/core';
import { LucideArchive, LucideEllipsis, LucideMailOpen, LucideTrash2 } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup } from '@/components/ui/swipe-actions/swipe-actions';
import { PopupLazy } from '@/lib/popup';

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
    SwipeAction,
    SwipeActions,
    SwipeActionsContent,
    SwipeActionsGroup,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-2">
      <ul class="flex flex-col gap-2">
        @for (mail of shown(); track mail.id) {
          <li>
            <div t0SwipeActions [attr.aria-label]="'Message from ' + mail.from">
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
  protected readonly shown = computed(() => this.mails().filter(({ id }) => !this.gone().includes(id)));

  protected next(mail: { unread: boolean }): string {
    return mail.unread ? 'read' : 'unread';
  }

  protected toggle(id: number): void {
    this.mails.update((all) => all.map((mail) => (mail.id === id ? { ...mail, unread: !mail.unread } : mail)));
  }

  protected remove(id: number): void {
    this.gone.update((all) => [...all, id]);
  }
}
