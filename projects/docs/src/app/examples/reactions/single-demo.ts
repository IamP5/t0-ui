import { Component, signal } from '@angular/core';
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';

@Component({
  selector: 'docs-reactions-single-demo',
  imports: [Reaction, ReactionCount, Reactions],
  template: `
    <div class="flex flex-col items-center gap-3">
      <p id="helpful" class="text-sm">Was this page helpful?</p>
      <div t0Reactions [(value)]="mine" aria-labelledby="helpful">
        @for (reaction of reactions; track reaction.name) {
          <button t0Reaction [value]="reaction.name">
            <span role="img" [attr.aria-label]="reaction.name">{{ reaction.emoji }}</span>
            <span t0ReactionCount [value]="reaction.others + (mine().includes(reaction.name) ? 1 : 0)"></span>
          </button>
        }
      </div>
    </div>
  `,
})
export class ReactionsSingleDemo {
  protected readonly mine = signal<string[]>([]);
  protected readonly reactions = [
    { name: 'Helpful', emoji: '😀', others: 118 },
    { name: 'So-so', emoji: '😐', others: 23 },
    { name: 'Not helpful', emoji: '🙁', others: 9 },
  ];
}
