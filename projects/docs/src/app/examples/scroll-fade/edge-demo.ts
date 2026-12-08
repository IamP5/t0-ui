import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'docs-scroll-fade-edge-demo',
  template: `
    <ng-template #tasks>
      <div class="flex flex-col gap-1.5 p-1.5">
        @for (item of items; track item) {
          <div class="rounded-lg bg-muted px-3 py-2.5 text-sm">{{ item }}</div>
        }
      </div>
    </ng-template>
    <ng-template #teams>
      <div class="flex w-max gap-1.5 p-1.5">
        @for (tag of tags; track tag) {
          <div class="shrink-0 rounded-lg bg-muted px-3 py-2.5 text-sm">{{ tag }}</div>
        }
      </div>
    </ng-template>
    <div class="mx-auto flex max-w-xs min-w-0 flex-col gap-6">
      <div class="flex flex-col gap-3">
        <div class="overflow-hidden rounded-2xl border">
          <div role="region" aria-label="Tasks, faded at the top" class="h-36 scroll-fade-t no-scrollbar overflow-y-auto">
            <ng-container [ngTemplateOutlet]="tasks" />
          </div>
        </div>
        <p class="text-center font-mono text-xs text-muted-foreground">scroll-fade-t</p>
      </div>
      <div class="flex flex-col gap-3">
        <div class="overflow-hidden rounded-2xl border">
          <div role="region" aria-label="Tasks, faded at the bottom" class="h-36 scroll-fade-b no-scrollbar overflow-y-auto">
            <ng-container [ngTemplateOutlet]="tasks" />
          </div>
        </div>
        <p class="text-center font-mono text-xs text-muted-foreground">scroll-fade-b</p>
      </div>
      <div class="flex flex-col gap-3">
        <div class="overflow-hidden rounded-2xl border">
          <div role="region" aria-label="Teams, faded at the start" class="scroll-fade-s no-scrollbar overflow-x-auto">
            <ng-container [ngTemplateOutlet]="teams" />
          </div>
        </div>
        <p class="text-center font-mono text-xs text-muted-foreground">scroll-fade-s</p>
      </div>
      <div class="flex flex-col gap-3">
        <div class="overflow-hidden rounded-2xl border">
          <div role="region" aria-label="Teams, faded at the end" class="scroll-fade-e no-scrollbar overflow-x-auto">
            <ng-container [ngTemplateOutlet]="teams" />
          </div>
        </div>
        <p class="text-center font-mono text-xs text-muted-foreground">scroll-fade-e</p>
      </div>
    </div>
  `,
  imports: [NgTemplateOutlet],
})
export class ScrollFadeEdgeDemo {
  protected readonly items = ['Inbox triage', 'Design review', 'API contract', 'QA pass', 'Launch notes', 'Metrics follow-up'];
  protected readonly tags = ['Design', 'Engineering', 'Marketing', 'Product', 'Research', 'Sales', 'Support', 'Operations'];
}
