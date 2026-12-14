import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { IconMorph } from '@/components/ui/icon-morph/icon-morph';

@Component({
  selector: 'docs-icon-morph-pairs-demo',
  imports: [Button, IconMorph],
  template: `
    <div class="flex flex-col items-center gap-6">
      <ul class="grid grid-cols-2 gap-x-8 gap-y-4 text-sm text-muted-foreground sm:grid-cols-3">
        @for (pair of pairs; track pair) {
          <li class="flex items-center gap-2">
            <svg t0IconMorph [pair]="pair" [state]="second()" class="text-foreground" />
            {{ pair }}
          </li>
        }
      </ul>
      <button t0Button variant="outline" size="sm" (action)="second.set(!second())">Change state</button>
    </div>
  `,
})
export class IconMorphPairsDemo {
  protected readonly pairs = [
    'menu-close',
    'plus-minus',
    'plus-close',
    'play-pause',
    'chevron-down-up',
    'arrow-right-check',
  ] as const;
  protected readonly second = signal(false);
}
