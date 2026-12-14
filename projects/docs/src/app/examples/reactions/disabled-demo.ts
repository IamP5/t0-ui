import { Component } from '@angular/core';
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';

@Component({
  selector: 'docs-reactions-disabled-demo',
  imports: [Reaction, ReactionCount, Reactions],
  template: `
    <div t0Reactions multiple disabled [defaultValue]="['heart']" aria-label="Reactions">
      <button t0Reaction value="heart">
        <span role="img" aria-label="Heart">❤️</span>
        <span t0ReactionCount [value]="31"></span>
      </button>
      <button t0Reaction value="party">
        <span role="img" aria-label="Party">🎉</span>
        <span t0ReactionCount [value]="8"></span>
      </button>
    </div>
  `,
})
export class ReactionsDisabledDemo {}
