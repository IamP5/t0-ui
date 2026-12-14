import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { TextReveal } from '@/components/ui/text-reveal/text-reveal';

@Component({
  selector: 'docs-text-reveal-demo',
  imports: [Button, TextReveal],
  template: `
    <div class="flex flex-col items-center gap-6 text-center">
      <h2
        t0TextReveal
        #headline="t0TextReveal"
        text="Ship the parts your users see"
        class="max-w-md text-4xl font-semibold tracking-tight text-balance"
      ></h2>
      <button t0Button variant="outline" size="sm" (action)="headline.replay()">Play again</button>
    </div>
  `,
})
export class TextRevealDemo {}
