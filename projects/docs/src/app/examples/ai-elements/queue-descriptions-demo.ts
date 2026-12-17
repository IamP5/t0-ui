import { NgTemplateOutlet } from '@angular/common';
import { Component, input } from '@angular/core';
import { LucideCircle, LucideCircleCheck, LucideListChecks, LucideListTodo } from '@lucide/angular';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

interface Todo {
  title: string;
  description?: string;
  done: boolean;
}

const todos: Todo[] = [
  {
    title: 'Write the migration guide',
    description: 'Cover the renamed props and the new data attributes.',
    done: true,
  },
  { title: 'Add a changeset', done: true },
  {
    title: 'Fix the focus ring on the select trigger',
    description: 'It is clipped by overflow-hidden on the field.',
    done: false,
  },
  { title: 'Update the registry snapshots', done: false },
  {
    title: 'Add tests for the combobox',
    description: 'Typing, clearing and keyboard selection.',
    done: false,
  },
];

/** A todo with a description opens to show it. A todo without one stays a line. */
@Component({
  selector: 'docs-ai-elements-queue-descriptions-todo',
  imports: [
    LucideCircle,
    LucideCircleCheck,
    NgTemplateOutlet,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  host: { class: 'contents' },
  template: `
    <ng-template #line>
      <span t0TraceLine>
        <span t0TraceIcon>
          @if (todo().done) {
            <svg lucideCircleCheck />
          } @else {
            <svg lucideCircle />
          }
        </span>
        <span t0TraceTitle>{{ todo().title }}</span>
      </span>
    </ng-template>

    @if (todo().description; as description) {
      <div t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger><ng-container [ngTemplateOutlet]="line" /></button>
        <div t0TraceCollapsiblePanel>{{ description }}</div>
      </div>
    } @else {
      <ng-container [ngTemplateOutlet]="line" />
    }
  `,
})
class TodoRow {
  readonly todo = input.required<Todo>();
}

@Component({
  selector: 'docs-ai-elements-queue-descriptions-demo',
  imports: [
    LucideListChecks,
    LucideListTodo,
    TodoRow,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideListTodo /></span>
            <span t0TraceTitle>{{ pending.length }} to do</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted>
          <div t0Trace>
            @for (todo of pending; track todo.title) {
              <docs-ai-elements-queue-descriptions-todo [todo]="todo" />
            }
          </div>
        </div>
      </div>
      <div t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideListChecks /></span>
            <span t0TraceTitle>{{ completed.length }} completed</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted>
          <div t0Trace>
            @for (todo of completed; track todo.title) {
              <docs-ai-elements-queue-descriptions-todo [todo]="todo" />
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsQueueDescriptionsDemo {
  protected readonly pending = todos.filter((todo) => !todo.done);
  protected readonly completed = todos.filter((todo) => todo.done);
}
