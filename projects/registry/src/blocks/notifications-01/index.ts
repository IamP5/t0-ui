import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { LucideCheckCheck } from '@lucide/angular';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { Toaster, createToaster } from '@/components/ui/toast/toast';
import { NotificationList, type NotificationView } from './components/notification-list';
import { notifications, type NotificationItem, type NotificationPlace } from './components/data';

const VIEWS: readonly { value: NotificationView; tab: string; label: string; shows: (row: NotificationItem) => boolean }[] = [
  { value: 'inbox', tab: 'Inbox', label: 'Notifications', shows: (row) => row.place === 'inbox' },
  { value: 'unread', tab: 'Unread', label: 'Unread notifications', shows: (row) => row.place === 'inbox' && row.unread },
  { value: 'archive', tab: 'Archive', label: 'Archived notifications', shows: (row) => row.place === 'archive' },
];

const MOVED: Readonly<Record<NotificationPlace, string>> = { inbox: 'Moved to the inbox', archive: 'Archived', trash: 'Deleted' };

@Component({
  selector: 't0-notifications-01',
  imports: [AnimatedCounter, Badge, Button, LucideCheckCheck, NotificationList, Tabs, TabsList, TabsPanel, TabsTab, Toaster],
  host: { class: 'flex min-h-svh w-full justify-center p-4 md:p-10' },
  template: `
    <div class="flex w-full max-w-xl flex-col gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <h1 class="font-heading text-xl font-semibold">Notifications</h1>
        <span t0Badge variant="secondary"><span t0AnimatedCounter [value]="unread().length"></span> unread</span>
        <!-- On a phone the icon alone, because the text does not fit beside the title in every style. -->
        <button t0Button variant="ghost" size="sm" class="-me-2 ms-auto" [disabled]="!unread().length" focusableWhenDisabled (action)="readAll()">
          <svg lucideCheckCheck data-icon="inline-start" /> <span class="max-sm:sr-only">Mark all as read</span>
        </button>
      </div>
      <div t0Tabs [(value)]="view">
        <div t0TabsList aria-label="Show notifications">
          @for (tab of views; track tab.value) {
            <button t0TabsTab [value]="tab.value">{{ tab.tab }}</button>
          }
        </div>
        @for (tab of views; track tab.value) {
          <div t0TabsPanel [value]="tab.value">
            @if (view() === tab.value) {
              <t0-notification-list
                [notifications]="shown()"
                [view]="tab.value"
                [label]="tab.label"
                (unreadChange)="change($event.id, { unread: $event.unread })"
                (placeChange)="move($event.id, $event.place)"
              />
            }
          </div>
        }
      </div>
    </div>
    <!-- A queue of its own, so the block works with and without a toaster in the app. -->
    <div t0Toaster aria-label="Changes to notifications" [toaster]="toast"></div>
  `,
})
export class Notifications01 {
  protected readonly views = VIEWS;
  /** A toast holds the only way back from a delete, so it stays longer than the 5 seconds of ui-sdk. */
  protected readonly toast = createToaster({ duration: 10_000 });

  protected readonly view = signal<NotificationView>('inbox');
  protected readonly all = signal(notifications);
  protected readonly unread = computed(() => this.all().filter((row) => row.place === 'inbox' && row.unread));
  protected readonly shown = computed(() => this.all().filter(VIEWS.find(({ value }) => value === this.view())!.shows));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.toast.dismiss());
  }

  protected change(id: string, patch: Partial<NotificationItem>): void {
    this.all.update((all) => all.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  /** A deleted row goes to the trash, which no tab shows, so undo has it. An app sends the change to its server here. */
  protected move(id: string, place: NotificationPlace): void {
    const row = this.all().find((row) => row.id === id);
    if (!row || row.place === place) return;
    this.change(id, { place });
    this.toast(MOVED[place], {
      description: `${row.from}, ${row.subject}`,
      action: { label: 'Undo', onAction: () => this.change(id, { place: row.place }) },
    });
  }

  protected readAll(): void {
    const ids = new Set(this.unread().map(({ id }) => id));
    const mark = (unread: boolean) => this.all.update((all) => all.map((row) => (ids.has(row.id) ? { ...row, unread } : row)));
    mark(false);
    this.toast('All marked as read', { action: { label: 'Undo', onAction: () => mark(true) } });
  }
}
