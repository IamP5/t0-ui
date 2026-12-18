import { Component, computed, input, output } from '@angular/core';
import {
  LucideArchive,
  LucideCircleCheck,
  LucideEllipsis,
  LucideInbox,
  LucideMail,
  LucideMailOpen,
  LucideTrash,
  LucideTriangleExclamationPoint,
} from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar/avatar';
import {
  Menu,
  MenuContent,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup } from '@/components/ui/swipe-actions/swipe-actions';
import { PopupLazy } from '@/lib/popup';
import type { NotificationItem, NotificationPlace } from './data';

// A swipe cannot be seen, and not everyone can make one. So the menu holds the same three actions.
@Component({
  selector: 't0-notification-row',
  imports: [
    Avatar,
    AvatarFallback,
    ButtonPrimitive,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemTitle,
    LucideArchive,
    LucideCircleCheck,
    LucideEllipsis,
    LucideInbox,
    LucideMail,
    LucideMailOpen,
    LucideTrash,
    LucideTriangleExclamationPoint,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    SwipeAction,
    SwipeActions,
    SwipeActionsContent,
    SwipeActionsGroup,
  ],
  host: { class: 'block' },
  template: `
    @let row = notification();
    @let archived = row.place === 'archive';
    <div t0SwipeActions [attr.aria-label]="'Notification from ' + name()">
      <div t0SwipeActionsGroup side="start">
        <button t0SwipeAction variant="default" fullSwipe [attr.aria-label]="'Mark ' + name() + ' as ' + next()" (action)="unreadChange.emit(!row.unread)">
          @if (row.unread) {
            <svg lucideMailOpen />
          } @else {
            <svg lucideMail />
          }
        </button>
      </div>
      <div t0SwipeActionsContent>
        <div t0Item variant="outline" size="sm">
          <div t0ItemMedia>
            <span t0Avatar aria-hidden="true">
              <span t0AvatarFallback>
                @if (row.initials) {
                  {{ row.initials }}
                } @else if (row.kind === 'warning') {
                  <svg lucideTriangleExclamationPoint class="size-4 text-destructive" />
                } @else {
                  <svg lucideCircleCheck class="size-4" />
                }
              </span>
            </span>
          </div>
          <div t0ItemContent class="min-w-0">
            <div t0ItemTitle class="max-w-full">
              <span class="min-w-0 truncate">{{ row.from }}</span>
              <span class="shrink-0 text-xs font-normal whitespace-nowrap text-muted-foreground">{{ row.time }}</span>
              <span [attr.data-read]="row.unread ? null : ''" class="size-2 shrink-0 rounded-full bg-primary motion-effects data-read:opacity-0">
                @if (row.unread) {
                  <span class="sr-only">Unread</span>
                }
              </span>
            </div>
            <p t0ItemDescription>
              {{ row.text }}
              <a uiButton [href]="row.href" [attr.aria-label]="'Open ' + row.subject" (action)="unreadChange.emit(false)">{{ row.subject }}</a>
            </p>
          </div>
          <div t0ItemActions>
            <ng-container t0Menu presentation="auto">
              <button #trigger t0MenuTrigger variant="ghost" size="icon-sm" [attr.aria-label]="'Actions for ' + name()"><svg lucideEllipsis /></button>
              <div t0MenuContent align="end" class="w-44">
                <ng-container *t0PopupLazy>
                  <span t0MenuHighlight></span>
                  <div t0MenuItem value="read" (select)="fromMenu(trigger); unreadChange.emit(!row.unread)">
                    @if (row.unread) {
                      <svg lucideMailOpen />
                    } @else {
                      <svg lucideMail />
                    }
                    Mark as {{ next() }}
                  </div>
                  <div t0MenuItem value="archive" (select)="fromMenu(trigger); placeChange.emit(archived ? 'inbox' : 'archive')">
                    @if (archived) {
                      <svg lucideInbox /> Move to inbox
                    } @else {
                      <svg lucideArchive /> Archive
                    }
                  </div>
                  <div t0MenuSeparator></div>
                  <div t0MenuItem value="delete" variant="destructive" (select)="fromMenu(trigger); placeChange.emit('trash')"><svg lucideTrash /> Delete</div>
                </ng-container>
              </div>
            </ng-container>
          </div>
        </div>
      </div>
      <div t0SwipeActionsGroup side="end">
        <button
          t0SwipeAction
          [attr.aria-label]="archived ? 'Move ' + name() + ' to the inbox' : 'Archive ' + name()"
          (action)="placeChange.emit(archived ? 'inbox' : 'archive')"
        >
          @if (archived) {
            <svg lucideInbox />
          } @else {
            <svg lucideArchive />
          }
        </button>
        <button t0SwipeAction variant="destructive" fullSwipe [attr.aria-label]="'Delete ' + name()" (action)="placeChange.emit('trash')">
          <svg lucideTrash />
        </button>
      </div>
    </div>
  `,
})
export class NotificationRow {
  readonly notification = input.required<NotificationItem>();

  readonly unreadChange = output<boolean>();
  readonly placeChange = output<NotificationPlace>();

  /** Every row has the same controls, so their names say which row it is. One sender can have two rows. */
  protected readonly name = computed(() => `${this.notification().from}, ${this.notification().subject}`);
  protected readonly next = computed(() => (this.notification().unread ? 'read' : 'unread'));

  /**
   * The row can leave with its menu still open. Focus goes back to the button first, so the list
   * hands it to the same button of the next row.
   */
  protected fromMenu(trigger: HTMLElement): void {
    trigger.focus({ preventScroll: true });
  }
}
