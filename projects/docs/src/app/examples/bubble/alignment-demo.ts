import { Component } from '@angular/core';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';

@Component({
  selector: 'docs-bubble-alignment-demo',
  imports: [Bubble, BubbleContent],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Bubble variant="muted">
        <div t0BubbleContent>This bubble is aligned to the start. This is the default alignment.</div>
      </div>
      <div t0Bubble align="end">
        <div t0BubbleContent>This bubble is aligned to the end. Use this for user messages.</div>
      </div>
    </div>
  `,
})
export class BubbleAlignmentDemo {}
