import { Component, DestroyRef, inject, signal } from '@angular/core';
import { LucideCheck, LucideCopy, LucidePencil, LucideRefreshCcw, LucideThumbsDown, LucideThumbsUp } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Message, MessageContent, MessageFooter } from '@/components/ui/message/message';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { Markdown } from './markdown';

const reply = [
  'Install Dialog, then open it from the gear button in `site-header.ts`.',
  '',
  '```bash',
  'npx shadcn@4.24.1 add @t0/dialog',
  '```',
  '',
  'Put `t0DialogTrigger` on the button and the settings form in `t0DialogContent`. Focus moves into the dialog when it opens, and **Esc** closes it.',
].join('\n');

@Component({
  selector: 'docs-ai-elements-message-pattern-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    LucideCheck,
    LucideCopy,
    LucidePencil,
    LucideRefreshCcw,
    LucideThumbsDown,
    LucideThumbsUp,
    Markdown,
    Message,
    MessageContent,
    MessageFooter,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div class="mx-auto flex w-full max-w-md flex-col gap-8 py-6 text-sm">
      <div t0Message align="end">
        <div t0MessageContent class="gap-2">
          <div t0Bubble align="end" variant="muted">
            <div t0BubbleContent>How do I add a settings dialog? It should open from the gear icon in the header.</div>
          </div>
          <div t0MessageFooter>
            <ng-container t0Tooltip>
              <button t0Button t0TooltipTrigger variant="ghost" size="icon-sm" aria-label="Copy question">
                <svg lucideCopy />
              </button>
              <div t0TooltipContent><p>Copy</p></div>
            </ng-container>
            <ng-container t0Tooltip>
              <button t0Button t0TooltipTrigger variant="ghost" size="icon-sm" aria-label="Edit">
                <svg lucidePencil />
              </button>
              <div t0TooltipContent><p>Edit</p></div>
            </ng-container>
          </div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageContent class="gap-2">
          <docs-markdown [text]="reply" />
          <div t0MessageFooter class="px-0">
            <ng-container t0Tooltip>
              <button t0Button t0TooltipTrigger variant="ghost" size="icon-sm" [attr.aria-label]="copied() ? 'Copied reply' : 'Copy reply'" (action)="copy()">
                @if (copied()) {
                  <svg lucideCheck />
                } @else {
                  <svg lucideCopy />
                }
              </button>
              <div t0TooltipContent>
                <p>{{ copied() ? 'Copied' : 'Copy' }}</p>
              </div>
            </ng-container>
            <ng-container t0Tooltip>
              <button
                t0Button
                t0TooltipTrigger
                variant="ghost"
                size="icon-sm"
                aria-label="Good response"
                [attr.aria-pressed]="feedback() === 'like'"
                (action)="toggle('like')"
              >
                <svg lucideThumbsUp [class.fill-current]="feedback() === 'like'" />
              </button>
              <div t0TooltipContent><p>Good response</p></div>
            </ng-container>
            <ng-container t0Tooltip>
              <button
                t0Button
                t0TooltipTrigger
                variant="ghost"
                size="icon-sm"
                aria-label="Bad response"
                [attr.aria-pressed]="feedback() === 'dislike'"
                (action)="toggle('dislike')"
              >
                <svg lucideThumbsDown [class.fill-current]="feedback() === 'dislike'" />
              </button>
              <div t0TooltipContent><p>Bad response</p></div>
            </ng-container>
            <ng-container t0Tooltip>
              <button t0Button t0TooltipTrigger variant="ghost" size="icon-sm" aria-label="Retry">
                <svg lucideRefreshCcw />
              </button>
              <div t0TooltipContent><p>Retry</p></div>
            </ng-container>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsMessagePatternDemo {
  protected readonly reply = reply;
  protected readonly copied = signal(false);
  protected readonly feedback = signal<'like' | 'dislike' | null>(null);

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected copy(): void {
    void navigator.clipboard.writeText(reply);
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), 2000);
  }

  protected toggle(value: 'like' | 'dislike'): void {
    this.feedback.update((current) => (current === value ? null : value));
  }
}
