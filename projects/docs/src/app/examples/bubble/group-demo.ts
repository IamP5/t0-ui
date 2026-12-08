import { Component } from '@angular/core';
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from '@/components/ui/bubble/bubble';

@Component({
  selector: 'docs-bubble-group-demo',
  imports: [Bubble, BubbleContent, BubbleGroup, BubbleReactions],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Bubble variant="muted">
        <div t0BubbleContent>Can you tell me what's the issue?</div>
      </div>
      <div t0BubbleGroup>
        <div t0Bubble align="end">
          <div t0BubbleContent>You tell me!</div>
        </div>
        <div t0Bubble align="end">
          <div t0BubbleContent>It worked yesterday. You broke it!</div>
        </div>
        <div t0Bubble align="end">
          <div t0BubbleContent>Find the bug and fix it.</div>
          <div t0BubbleReactions role="img" aria-label="Reactions: eyes" align="start">
            <span>👀</span>
          </div>
        </div>
      </div>
      <div t0Bubble variant="muted">
        <div t0BubbleContent>Want me to diff yesterday's you against today's you? It's a bit embarrassing.</div>
      </div>
    </div>
  `,
})
export class BubbleGroupDemo {}
