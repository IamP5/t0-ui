import { Component, signal, viewChildren } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { TextReveal } from '@/components/ui/text-reveal/text-reveal';

@Component({
  selector: 'docs-text-reveal-lab',
  imports: [Button, TextReveal],
  template: `
    <div class="flex flex-col items-start gap-8">
      <div class="flex flex-wrap gap-2">
        <button t0Button variant="outline" (action)="replay()">Play every headline</button>
        <button t0Button variant="outline" (action)="city.set(city() === 'Lisbon' ? 'Porto' : 'Lisbon')">Change the city</button>
      </div>
      @for (by of parts; track by) {
        <div class="flex flex-wrap items-baseline gap-x-10 gap-y-4 text-xl font-medium">
          @for (variant of variants; track variant) {
            <h3 t0TextReveal [by]="by" [variant]="variant" [text]="variant + ' by ' + by"></h3>
          }
        </div>
      }
      <h2
        t0TextReveal
        class="max-w-sm text-3xl font-semibold tracking-tight text-balance"
        text="A longer headline that wraps onto a second and a third line of its box"
      ></h2>
      <h3 t0TextReveal by="char" class="text-xl font-medium" [text]="'Made in ' + city()"></h3>
      <h3 t0TextReveal dir="rtl" lang="ar" by="char" class="text-2xl font-semibold" text="مرحبا بالعالم الجميل"></h3>
      <p t0TextReveal variant="blur" margin="0px" class="text-sm text-muted-foreground" text="A short line under a headline"></p>
    </div>
  `,
})
export class TextRevealLab {
  protected readonly parts = ['word', 'char', 'line'] as const;
  protected readonly variants = ['rise', 'fade', 'blur'] as const;
  protected readonly city = signal('Lisbon');
  private readonly headlines = viewChildren(TextReveal);

  protected replay() {
    for (const headline of this.headlines()) headline.replay();
  }
}
