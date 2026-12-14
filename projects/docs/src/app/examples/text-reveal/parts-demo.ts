import { Component, viewChildren } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { TextReveal } from '@/components/ui/text-reveal/text-reveal';

@Component({
  selector: 'docs-text-reveal-parts-demo',
  imports: [Button, TextReveal],
  template: `
    <div class="flex flex-col items-center gap-6 text-center text-2xl font-semibold tracking-tight">
      <h3 t0TextReveal by="word" text="Word after word"></h3>
      <h3 t0TextReveal by="char" text="Letter after letter"></h3>
      <h3 t0TextReveal by="line" [text]="lines"></h3>
      <button t0Button variant="outline" size="sm" (action)="replay()">Play the parts again</button>
    </div>
  `,
})
export class TextRevealPartsDemo {
  protected readonly lines = 'Line after line,\nwhere you break them';
  private readonly headlines = viewChildren(TextReveal);

  protected replay() {
    for (const headline of this.headlines()) headline.replay();
  }
}
