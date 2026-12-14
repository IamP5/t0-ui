import { Component, signal } from '@angular/core';
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';

@Component({
  selector: 'docs-reactions-demo',
  imports: [Reaction, ReactionCount, Reactions],
  template: `
    <div t0Reactions multiple [(value)]="mine" aria-label="Reactions">
      @for (reaction of reactions; track reaction.name) {
        <button t0Reaction [value]="reaction.name">
          <span role="img" [attr.aria-label]="reaction.name">{{ reaction.emoji }}</span>
          <span t0ReactionCount [value]="reaction.others + (mine().includes(reaction.name) ? 1 : 0)"></span>
        </button>
      }
    </div>
  `,
})
export class ReactionsDemo {
  protected readonly mine = signal<string[]>(['Heart']);
  protected readonly reactions = [
    { name: 'Thumbs up', emoji: '👍', others: 9 },
    { name: 'Heart', emoji: '❤️', others: 4 },
    { name: 'Party', emoji: '🎉', others: 2 },
    { name: 'Eyes', emoji: '👀', others: 19 },
  ];
}
