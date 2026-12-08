import { Component } from '@angular/core';
import { Bubble, BubbleContent, BubbleReactions } from '@/components/ui/bubble/bubble';

// Upstream renders the ghost bubble's text through its Markdown component. The paragraphs are written out here.
@Component({
  selector: 'docs-bubble-variants-demo',
  imports: [Bubble, BubbleContent, BubbleReactions],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-12 py-12">
      <div t0Bubble>
        <div t0BubbleContent>This is the default primary bubble.</div>
      </div>
      <div t0Bubble variant="secondary" align="end">
        <div t0BubbleContent>This is the secondary variant.</div>
      </div>
      <div t0Bubble variant="muted">
        <div t0BubbleContent>This one is muted. It uses a lower emphasis color for the chat bubble.</div>
        <div t0BubbleReactions role="img" aria-label="Reaction: thumbs up">
          <span>👍</span>
        </div>
      </div>
      <div t0Bubble variant="tinted" align="end">
        <div t0BubbleContent>This one is tinted. The tint is a softer color derived from the primary color.</div>
      </div>
      <div t0Bubble variant="outline">
        <div t0BubbleContent>We can also use an outlined variant.</div>
      </div>
      <div t0Bubble variant="destructive" align="end">
        <div t0BubbleContent>Or a destructive variant with a reaction.</div>
        <div t0BubbleReactions role="img" aria-label="Reaction: fire">
          <span>🔥</span>
        </div>
      </div>
      <div t0Bubble variant="ghost">
        <div t0BubbleContent>
          <div class="space-y-4">
            <p>
              Ghost bubbles work for assistant text, <strong>markdown</strong>, and other content that should not be
              framed.
            </p>
            <p>
              This is perfect for assistant messages that should not have a frame and can take the full width of the
              container. You can also render
              <code class="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em]">code</code> in it.
            </p>
            <p>Ghost bubbles are full width and can take the full width of the container.</p>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class BubbleVariantsDemo {}
