import { Component, signal } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-bubble-lab',
  imports: [Bubble, BubbleContent, BubbleGroup, BubbleReactions, Button, ButtonPrimitive],
  template: `
    <div class="grid w-full items-start gap-x-8 gap-y-12 sm:grid-cols-2">
      <div class="flex flex-col gap-4">
        @for (variant of variants; track variant) {
          <div t0Bubble [variant]="variant">
            <div t0BubbleContent>A {{ variant }} bubble at the start.</div>
          </div>
        }
      </div>
      <div class="flex flex-col gap-4">
        @for (variant of variants; track variant) {
          <div t0Bubble [variant]="variant" align="end">
            <div t0BubbleContent>A {{ variant }} bubble at the end.</div>
          </div>
        }
      </div>

      <div class="flex flex-col gap-10">
        <div t0Bubble variant="muted">
          <div t0BubbleContent>Reactions at the bottom end, the default corner.</div>
          <div t0BubbleReactions role="img" aria-label="Reactions: eyes, rocket, and 2 more">
            <span>👀</span>
            <span>🚀</span>
            <span>+2</span>
          </div>
        </div>
        <div t0Bubble variant="muted" align="end">
          <div t0BubbleContent>Reactions at the bottom start.</div>
          <div t0BubbleReactions align="start" role="img" aria-label="Reactions: thumbs up, surprised">
            <span>👍</span>
            <span>😮</span>
          </div>
        </div>
        <div t0Bubble>
          <div t0BubbleContent>Reactions at the top end.</div>
          <div t0BubbleReactions side="top" role="img" aria-label="Reaction: fire">
            <span>🔥</span>
          </div>
        </div>
        <div t0Bubble align="end">
          <div t0BubbleContent>Reactions at the top start.</div>
          <div t0BubbleReactions side="top" align="start" role="img" aria-label="Reactions: party popper, clapping hands">
            <span>🎉</span>
            <span>👏</span>
          </div>
        </div>
        <div t0Bubble variant="destructive">
          <div t0BubbleContent>Are you sure I can run this command?</div>
          <div t0BubbleReactions>
            <button t0Button variant="ghost" size="xs" (action)="answer.set('Running the command.')">
              Yes, run it
            </button>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-8">
        <div t0Bubble variant="muted">
          <div t0BubbleContent>{{ answer() }}</div>
        </div>
        <div t0BubbleGroup>
          @for (reply of replies; track reply.label) {
            <div t0Bubble variant="tinted" align="end">
              <button t0BubbleContent uiButton (action)="answer.set(reply.answer)">{{ reply.label }}</button>
            </div>
          }
          <div t0Bubble variant="outline" align="end">
            <a t0BubbleContent uiButton href="/components/bubble">Read about bubbles</a>
          </div>
        </div>
        <div t0Bubble variant="ghost">
          <p t0BubbleContent>
            A ghost bubble has no surface and no padding, so it can hold long text, such as an answer
            that runs over several lines.
          </p>
        </div>
      </div>
    </div>
  `,
})
export class BubbleLab {
  protected readonly variants = ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive'] as const;
  protected readonly replies = [
    { label: 'I forgot my password', answer: 'A reset link is on its way.' },
    { label: 'I need help with my subscription', answer: 'Your plan renews on the first of the month.' },
    { label: 'Something else. Talk to a human.', answer: 'A person joins this chat in a minute.' },
  ] as const;
  protected readonly answer = signal('How can I help you today?');
}
