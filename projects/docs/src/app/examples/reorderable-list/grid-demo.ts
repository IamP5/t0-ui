import { Component, signal } from '@angular/core';
import { LucideCalendar, LucideChartLine, LucideCloudSun, LucideInbox, LucideListChecks, LucideNotebook } from '@lucide/angular';
import { ReorderableHandle, ReorderableItem, ReorderableList } from '@/components/ui/reorderable-list/reorderable-list';

@Component({
  selector: 'docs-reorderable-list-grid-demo',
  imports: [
    LucideCalendar,
    LucideChartLine,
    LucideCloudSun,
    LucideInbox,
    LucideListChecks,
    LucideNotebook,
    ReorderableHandle,
    ReorderableItem,
    ReorderableList,
  ],
  template: `
    <ul t0ReorderableList #list="t0ReorderableList" orientation="grid" aria-label="Widgets" class="w-full max-w-sm grid-cols-3" [(order)]="widgets">
      @for (widget of list.items(); track widget) {
        <li t0ReorderableItem [value]="widget" class="p-0">
          <button t0ReorderableHandle size="default" class="h-20 w-full flex-col rounded-[inherit] text-foreground">
            @switch (widget) {
              @case ('Calendar') {
                <svg lucideCalendar />
              }
              @case ('Weather') {
                <svg lucideCloudSun />
              }
              @case ('Inbox') {
                <svg lucideInbox />
              }
              @case ('Tasks') {
                <svg lucideListChecks />
              }
              @case ('Notes') {
                <svg lucideNotebook />
              }
              @case ('Sales') {
                <svg lucideChartLine />
              }
            }
            {{ widget }}
          </button>
        </li>
      }
    </ul>
  `,
})
export class ReorderableListGridDemo {
  protected readonly widgets = signal(['Calendar', 'Weather', 'Inbox', 'Tasks', 'Notes', 'Sales']);
}
