import { Component } from '@angular/core';
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from '@/components/ui/bubble/bubble';

@Component({
  selector: 'docs-bubble-demo',
  imports: [Bubble, BubbleContent, BubbleGroup, BubbleReactions],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Bubble align="end">
        <div t0BubbleContent>Hey there! what's up?</div>
      </div>
      <div t0BubbleGroup>
        <div t0Bubble variant="muted">
          <div t0BubbleContent>Hey! Want to see chat bubbles?</div>
        </div>
        <div t0Bubble variant="muted">
          <div t0BubbleContent>
            I can group messages, switch sides, and keep the whole thread easy to scan.
          </div>
          <div t0BubbleReactions role="img" aria-label="Reaction: thumbs up">
            <span>👍</span>
          </div>
        </div>
      </div>
      <div t0Bubble align="end">
        <div t0BubbleContent>Sure. Hit me with your best demo.</div>
      </div>
      <div t0Bubble variant="muted">
        <div t0BubbleContent>
          Yes. You are reading a demo that is demoing itself. Very meta. Very on-brand.
        </div>
        <div t0BubbleReactions role="img" aria-label="Reactions: thumbs up, fire, eyes, and 2 more">
          <span>👍</span>
          <span>🔥</span>
          <span>👀</span>
          <span>+2</span>
        </div>
      </div>
    </div>
  `,
})
export class BubbleDemo {}
