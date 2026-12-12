import { Component } from '@angular/core';
import { columns } from './components/columns';
import { DataTable } from './components/data-table';
import { UserNav } from './components/user-nav';
import { tasks } from './data/tasks';

// Upstream's app/(app)/examples/tasks: a task and issue tracker built with TanStack Table. Under md
// it is a picture, as upstream's is.
@Component({
  selector: 'docs-tasks-example',
  imports: [DataTable, UserNav],
  host: { class: 'contents' },
  template: `
    <div class="md:hidden">
      <img src="/images/examples/tasks-light.png" width="1280" height="998" alt="Playground" class="block dark:hidden" />
      <img src="/images/examples/tasks-dark.png" width="1280" height="998" alt="Playground" class="hidden dark:block" />
    </div>
    <div class="hidden h-full flex-1 flex-col gap-8 p-8 md:flex">
      <div class="flex items-center justify-between gap-2">
        <div class="flex flex-col gap-1">
          <h2 class="text-2xl font-semibold tracking-tight">Welcome back!</h2>
          <p class="text-muted-foreground">Here's a list of your tasks for this month.</p>
        </div>
        <div class="flex items-center gap-2">
          <docs-tasks-user-nav />
        </div>
      </div>
      <docs-tasks-data-table [data]="tasks" [columns]="columns" />
    </div>
  `,
})
export class TasksExample {
  protected readonly tasks = tasks;
  protected readonly columns = columns;
}
