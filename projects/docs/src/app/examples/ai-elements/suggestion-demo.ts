import { Component, computed, signal } from '@angular/core';
import { LucideArrowUp, LucidePlus } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';
import { Message, MessageContent } from '@/components/ui/message/message';

const suggestions = [
  'Add a dark mode toggle',
  'Fix the failing build',
  'Write tests for the form',
  'Upgrade to Next.js 16',
  'Add a loading state',
  'Find unused dependencies',
];

const replies: Record<string, string> = {
  'Add a dark mode toggle': 'Added a ModeToggle to the site header. It calls setTheme from next-themes.',
  'Fix the failing build': 'The build failed on a missing import in app/page.tsx. I added it and the build passes.',
  'Write tests for the form':
    'Added four tests in signup-form.test.tsx. They cover the empty, invalid and valid states.',
  'Upgrade to Next.js 16':
    'Ran the codemod and bumped next to 16. Two routes needed async params, so I updated them.',
  'Add a loading state': 'Added a loading.tsx to the dashboard route. It shows skeletons while the data loads.',
  'Find unused dependencies':
    'Three packages are not imported anywhere: lodash, moment and classnames. Should I remove them?',
};

@Component({
  selector: 'docs-ai-elements-suggestion-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupTextarea,
    LucideArrowUp,
    LucidePlus,
    Message,
    MessageContent,
  ],
  template: `
    <div class="mx-auto flex w-full max-w-lg flex-col gap-6 py-6 text-sm">
      @if (turn(); as current) {
        <div class="flex flex-col gap-4">
          <div t0Message align="end">
            <div t0MessageContent>
              <div t0Bubble align="end" variant="muted">
                <div t0BubbleContent>{{ current.prompt }}</div>
              </div>
            </div>
          </div>
          <div t0Message>
            <div t0MessageContent>
              <p>{{ current.reply }}</p>
            </div>
          </div>
        </div>
      }
      <div class="flex flex-col gap-2">
        <div class="flex scroll-fade-x no-scrollbar gap-2 overflow-x-auto overscroll-x-contain">
          @for (suggestion of suggestions; track suggestion) {
            <button t0Button variant="outline" size="sm" class="shrink-0" (action)="send(suggestion)">{{ suggestion }}</button>
          }
        </div>
        <form (submit)="onSubmit($event)">
          <div t0InputGroup>
            <textarea
              t0InputGroupTextarea
              [(value)]="text"
              submitShortcut="enter"
              placeholder="Ask the agent to change your code..."
              aria-label="Message"
              class="p-3"
            ></textarea>
            <div t0InputGroupAddon align="block-end">
              <button t0InputGroupButton size="icon-sm" variant="outline" class="rounded-full" aria-label="Attach files">
                <svg lucidePlus />
              </button>
              <button
                t0InputGroupButton
                type="submit"
                size="icon-sm"
                variant="default"
                class="ml-auto rounded-full"
                [disabled]="!canSend()"
                aria-label="Send"
              >
                <svg lucideArrowUp />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class AiElementsSuggestionDemo {
  protected readonly suggestions = suggestions;
  protected readonly text = signal('');
  protected readonly turn = signal<{ prompt: string; reply: string } | null>(null);
  protected readonly canSend = computed(() => this.text().trim().length > 0);

  protected send(prompt: string): void {
    this.turn.set({
      prompt,
      reply: replies[prompt] ?? 'This demo only knows the suggestions. Pick one.',
    });
    this.text.set('');
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.canSend()) {
      return;
    }

    this.send(this.text().trim());
  }
}
