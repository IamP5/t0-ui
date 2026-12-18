import { Component, computed, input, output } from '@angular/core';
import { LucideArchive, LucideBell, LucideCheckCheck } from '@lucide/angular';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';
import { Presence, presenceList } from '@/lib/presence';
import type { NotificationItem, NotificationPlace } from './data';
import { NotificationRow } from './notification-row';

export type NotificationView = 'inbox' | 'unread' | 'archive';

const EMPTY: Readonly<Record<NotificationView, { title: string; description: string }>> = {
  inbox: { title: 'No notifications', description: 'What happens in your workspace shows up here.' },
  unread: { title: 'You are all caught up', description: 'Every notification in your inbox is read.' },
  archive: { title: 'Nothing archived', description: 'Archive a notification to keep it out of your inbox.' },
};

// A row that leaves closes to a height of 0 and the rows after it move up with it. The empty state
// opens in the same way while the last row closes. Focus goes from a row that leaves to the next one,
// and from the last one to the list.
@Component({
  selector: 't0-notification-list',
  imports: [Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, LucideArchive, LucideBell, LucideCheckCheck, NotificationRow, Presence],
  host: { class: 'block' },
  template: `
    <ul role="list" class="flex flex-col outline-none" [attr.aria-label]="label()">
      @for (row of rows(); track row.item.id) {
        <li [class]="opening" [t0Presence]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
          <div class="-mx-1 min-h-0 overflow-clip">
            <!-- The space between two rows, and the room for a focus ring. It closes with the row. -->
            <div class="p-1">
              <t0-notification-row
                [notification]="row.item"
                (unreadChange)="unreadChange.emit({ id: row.item.id, unread: $event })"
                (placeChange)="placeChange.emit({ id: row.item.id, place: $event })"
              />
            </div>
          </div>
        </li>
      }
    </ul>
    @for (row of empty(); track row.item) {
      <div [class]="opening" [t0Presence]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
        <div class="min-h-0 overflow-clip">
          <div t0Empty>
            <div t0EmptyHeader>
              <div t0EmptyMedia variant="icon">
                @switch (row.item) {
                  @case ('inbox') {
                    <svg lucideBell />
                  }
                  @case ('unread') {
                    <svg lucideCheckCheck />
                  }
                  @case ('archive') {
                    <svg lucideArchive />
                  }
                }
              </div>
              <div t0EmptyTitle>{{ texts[row.item].title }}</div>
              <div t0EmptyDescription>{{ texts[row.item].description }}</div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class NotificationList {
  readonly notifications = input.required<readonly NotificationItem[]>();
  readonly view = input.required<NotificationView>();
  readonly label = input.required<string>();

  readonly unreadChange = output<{ id: string; unread: boolean }>();
  readonly placeChange = output<{ id: string; place: NotificationPlace }>();

  protected readonly opening =
    'motion-presence motion-fade motion-morph grid grid-cols-1 grid-rows-[1fr] data-starting-style:grid-rows-[0fr] data-ending-style:grid-rows-[0fr] data-ending-style:has-data-running:delay-[calc(var(--motion-duration-moderate)*var(--motion-speed)*var(--motion-movement))]';
  protected readonly texts = EMPTY;
  protected readonly rows = presenceList(this.notifications, (row) => row.id);
  /** One row while there is no notification, so it comes and goes as they do. */
  protected readonly empty = presenceList(
    computed(() => (this.notifications().length ? [] : [this.view()])),
    (view) => view,
  );
}
