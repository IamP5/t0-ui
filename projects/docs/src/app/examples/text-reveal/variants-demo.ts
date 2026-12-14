import { Component, viewChildren } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { TextReveal } from '@/components/ui/text-reveal/text-reveal';

@Component({
  selector: 'docs-text-reveal-variants-demo',
  imports: [Button, TextReveal],
  template: `
    <div class="flex flex-col items-center gap-6 text-center text-2xl font-semibold tracking-tight">
      <h3 t0TextReveal variant="rise" text="Rise from the line below"></h3>
      <h3 t0TextReveal variant="fade" text="Fade in without moving"></h3>
      <h3 t0TextReveal variant="blur" text="Blur that clears up"></h3>
      <button t0Button variant="outline" size="sm" (action)="replay()">Play the variants again</button>
    </div>
  `,
})
export class TextRevealVariantsDemo {
  private readonly headlines = viewChildren(TextReveal);

  protected replay() {
    for (const headline of this.headlines()) headline.replay();
  }
}
