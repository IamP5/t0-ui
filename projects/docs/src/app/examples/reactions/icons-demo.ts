import { Component, signal } from '@angular/core';
import { LucideBookmark, LucideHeart, LucideThumbsUp } from '@lucide/angular';
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';

@Component({
  selector: 'docs-reactions-icons-demo',
  imports: [LucideBookmark, LucideHeart, LucideThumbsUp, Reaction, ReactionCount, Reactions],
  template: `
    <div t0Reactions multiple [(value)]="mine" aria-label="Reactions" class="*:data-pressed:[&_svg]:fill-current">
      <button t0Reaction value="like">
        <svg lucideThumbsUp role="img" aria-label="Like" />
        <span t0ReactionCount [value]="count('like', 12)"></span>
      </button>
      <button t0Reaction value="love">
        <svg lucideHeart role="img" aria-label="Love" />
        <span t0ReactionCount [value]="count('love', 7)"></span>
      </button>
      <button t0Reaction value="save">
        <svg lucideBookmark role="img" aria-label="Save" />
        <span t0ReactionCount [value]="count('save', 1)"></span>
      </button>
    </div>
  `,
})
export class ReactionsIconsDemo {
  protected readonly mine = signal<string[]>(['love']);

  protected count(value: string, others: number) {
    return others + (this.mine().includes(value) ? 1 : 0);
  }
}
