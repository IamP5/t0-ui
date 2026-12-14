import { Component, signal } from '@angular/core';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-animated-counter-demo',
  imports: [AnimatedCounter, Button],
  template: `
    <div class="flex flex-col items-center gap-4">
      <p class="text-sm text-muted-foreground">Followers</p>
      <p t0AnimatedCounter [value]="followers()" class="text-5xl font-semibold tracking-tight"></p>
      <div class="flex gap-2">
        <button t0Button variant="outline" size="sm" (action)="add(-250)">Remove 250</button>
        <button t0Button variant="outline" size="sm" (action)="add(1)">Add 1</button>
      </div>
    </div>
  `,
})
export class AnimatedCounterDemo {
  protected readonly followers = signal(1249);

  protected add(count: number) {
    this.followers.update((followers) => Math.max(0, followers + count));
  }
}
