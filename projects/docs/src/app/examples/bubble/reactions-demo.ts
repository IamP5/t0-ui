import { Component } from '@angular/core';
import { Bubble, BubbleContent, BubbleReactions } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-bubble-reactions-demo',
  imports: [Bubble, BubbleContent, BubbleReactions, Button, Toaster],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-12 py-12">
      <div t0Bubble variant="muted" align="end">
        <div t0BubbleContent>I don't need tests, I know my code works.</div>
        <div t0BubbleReactions align="start" role="img" aria-label="Reactions: thumbs up, surprised">
          <span>👍</span>
          <span>😮</span>
        </div>
      </div>
      <div t0Bubble variant="muted">
        <div t0BubbleContent>Bold. Fine I'll add some tests. I'll let you know when they're done.</div>
        <div t0BubbleReactions role="img" aria-label="Reactions: eyes, rocket, and 2 more">
          <span>👀</span>
          <span>🚀</span>
          <span>+2</span>
        </div>
      </div>
      <div t0Bubble variant="default" align="end">
        <div t0BubbleContent>Tests passed on the first try. All 142 of them. Looking good!</div>
        <div t0BubbleReactions side="top" align="start" role="img" aria-label="Reactions: party popper, clapping hands">
          <span>🎉</span>
          <span>👏</span>
        </div>
      </div>
      <div t0Bubble variant="destructive">
        <div t0BubbleContent>Are you sure I can run this command?</div>
        <div t0BubbleReactions>
          <button t0Button variant="ghost" size="xs" (action)="toaster.success('You clicked yes, running command...')">
            Yes, run it
          </button>
        </div>
      </div>
    </div>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class BubbleReactionsDemo {
  protected readonly toaster = createToaster();
}
