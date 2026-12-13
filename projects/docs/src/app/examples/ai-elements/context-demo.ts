import { Component } from '@angular/core';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
import { Progress } from '@/components/ui/progress/progress';
import { PopupLazy } from '@/lib/popup';

const usage = {
  input: 8420,
  output: 1260,
  reasoning: 980,
  limit: 128000,
};

const used = usage.input + usage.output + usage.reasoning;
const percent = Math.round((used / usage.limit) * 100);

function formatTokens(value: number): string {
  if (value < 1000) {
    return String(value);
  }

  return (value / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
}

const rows = [
  { label: 'Input', value: usage.input },
  { label: 'Output', value: usage.output },
  { label: 'Reasoning', value: usage.reasoning },
];

@Component({
  selector: 'docs-ai-elements-context-demo',
  imports: [HoverCard, HoverCardContent, HoverCardTrigger, PopupLazy, Progress],
  template: `
    <div class="flex justify-center py-12">
      <ng-container t0HoverCard [delay]="10" [closeDelay]="100">
        <button t0HoverCardTrigger type="button" variant="outline" size="sm">{{ percent }}% context</button>
        <div t0HoverCardContent class="flex w-64 flex-col gap-3">
          <ng-container *t0PopupLazy>
            <div class="flex items-center justify-between gap-3 text-sm">
              <span class="font-medium">Context</span>
              <span class="text-muted-foreground">{{ format(used) }} / {{ format(limit) }}</span>
            </div>
            <div t0Progress [value]="percent" aria-label="Context used"></div>
            <div class="flex flex-col gap-1 text-sm">
              @for (row of rows; track row.label) {
                <div class="flex justify-between gap-3">
                  <span class="text-muted-foreground">{{ row.label }}</span>
                  <span>{{ format(row.value) }}</span>
                </div>
              }
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class AiElementsContextDemo {
  protected readonly used = used;
  protected readonly limit = usage.limit;
  protected readonly percent = percent;
  protected readonly rows = rows;
  protected readonly format = formatTokens;
}
