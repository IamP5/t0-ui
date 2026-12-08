import { Component, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Collapsible, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';

const text = `The accessibility review found two focus states that were visually too subtle in dark mode.

I checked the dialog, menu, and drawer paths because each one renders focusable controls inside a layered surface.

The dialog and drawer are fine. The menu needs the hover and focus tokens split so keyboard focus stays visible when the pointer is not involved.

I also recommend keeping the change in the style file instead of the primitive so the other themes can choose their own focus treatment later.`;

const previewLength = 180;

@Component({
  selector: 'docs-bubble-collapsible-demo',
  imports: [Bubble, BubbleContent, Collapsible, CollapsibleTrigger, LucideChevronDown],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Bubble variant="muted">
        <div t0BubbleContent>How can I help you today?</div>
      </div>
      <div t0Bubble variant="muted" align="end">
        <div t0BubbleContent class="whitespace-pre-line">
          <div t0Collapsible [open]="open()" (openChange)="open.set($event)">
            <div>{{ open() || !isLong ? text : preview }}</div>
            @if (isLong) {
              <button t0CollapsibleTrigger variant="link" class="gap-1 p-0 text-muted-foreground">
                {{ open() ? 'Show less' : 'Show more' }}
                <svg lucideChevronDown data-icon="inline-end" class="group-data-open/button:rotate-180" />
              </button>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class BubbleCollapsibleDemo {
  protected readonly open = signal(false);
  protected readonly text = text;
  protected readonly isLong = text.length > previewLength;
  protected readonly preview = text.slice(0, previewLength) + '...';
}
