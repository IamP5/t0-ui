import { Component, signal } from '@angular/core';
import { LucideHeart } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';

@Component({
  selector: 'docs-reactions-lab',
  imports: [Button, LucideHeart, Reaction, ReactionCount, Reactions],
  template: `
    <div class="flex flex-col items-start gap-6">
      <div t0Reactions multiple [defaultValue]="['emoji', 'icon', 'bare']" aria-label="Every content, pressed">
        <button t0Reaction value="emoji">
          <span role="img" aria-label="Fire on">🔥</span> <span t0ReactionCount [value]="3"></span>
        </button>
        <button t0Reaction value="icon"><svg lucideHeart role="img" aria-label="Heart on" /> <span t0ReactionCount [value]="21"></span></button>
        <button t0Reaction value="bare"><span role="img" aria-label="Wave on">👋</span></button>
      </div>
      <div t0Reactions multiple aria-label="Every content, not pressed">
        <button t0Reaction value="emoji">
          <span role="img" aria-label="Fire off">🔥</span> <span t0ReactionCount [value]="3"></span>
        </button>
        <button t0Reaction value="icon"><svg lucideHeart role="img" aria-label="Heart off" /> <span t0ReactionCount [value]="21"></span></button>
        <button t0Reaction value="bare"><span role="img" aria-label="Wave off">👋</span></button>
      </div>

      <div class="flex items-center gap-3">
        <div t0Reactions multiple aria-label="Counts that change">
          <button t0Reaction value="a"><span role="img" aria-label="Clap">👏</span> <span t0ReactionCount [value]="count()"></span></button>
          <button t0Reaction value="b">
            <span role="img" aria-label="Star">⭐</span>
            <span t0ReactionCount [value]="count()" [format]="{}" locale="de-DE"></span>
          </button>
        </div>
        <button t0Button variant="outline" size="sm" (action)="count.set(count() * 11)">More people</button>
      </div>

      <div t0Reactions multiple class="w-40" [defaultValue]="['two']" aria-label="Wraps into lines">
        @for (name of ['one', 'two', 'three', 'four', 'five']; track name; let i = $index) {
          <button t0Reaction [value]="name">
            <span role="img" [attr.aria-label]="'Line ' + name">✨</span> <span t0ReactionCount [value]="i * 7"></span>
          </button>
        }
      </div>

      <div t0Reactions multiple orientation="vertical" [loop]="false" [defaultValue]="['up']" aria-label="Column">
        <button t0Reaction value="up"><span role="img" aria-label="Up">⬆️</span> <span t0ReactionCount [value]="5"></span></button>
        <button t0Reaction value="down"><span role="img" aria-label="Down">⬇️</span> <span t0ReactionCount [value]="1"></span></button>
      </div>

      <div t0Reactions multiple [defaultValue]="['brand']" aria-label="Colored">
        <button t0Reaction value="brand" class="data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary">
          <span role="img" aria-label="Crown">👑</span> <span t0ReactionCount [value]="6"></span>
        </button>
      </div>

      <button t0Reaction defaultPressed><span role="img" aria-label="Alone">🌱</span> <span t0ReactionCount [value]="1"></span></button>
    </div>
  `,
})
export class ReactionsLab {
  protected readonly count = signal(99);
}
