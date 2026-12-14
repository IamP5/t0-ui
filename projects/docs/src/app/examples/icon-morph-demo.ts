import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { IconMorph } from '@/components/ui/icon-morph/icon-morph';

@Component({
  selector: 'docs-icon-morph-demo',
  imports: [Button, IconMorph],
  template: `
    <div class="flex items-center gap-2">
      <button
        t0Button
        variant="outline"
        size="icon"
        [attr.aria-label]="playing() ? 'Pause' : 'Play'"
        (action)="playing.set(!playing())"
      >
        <svg t0IconMorph pair="play-pause" [state]="playing()" />
      </button>
      <button t0Button variant="outline" (action)="done.set(!done())">
        <span class="motion-swap">
          <span [attr.data-swap]="done() ? 'out' : null" [attr.aria-hidden]="done() || null">Continue</span>
          <span [attr.data-swap]="done() ? null : 'out'" [attr.aria-hidden]="!done() || null">All set</span>
        </span>
        <svg t0IconMorph pair="arrow-right-check" [state]="done()" />
      </button>
    </div>
  `,
})
export class IconMorphDemo {
  protected readonly playing = signal(false);
  protected readonly done = signal(false);
}
