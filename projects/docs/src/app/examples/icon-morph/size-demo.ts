import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { IconMorph } from '@/components/ui/icon-morph/icon-morph';

@Component({
  selector: 'docs-icon-morph-size-demo',
  imports: [Button, IconMorph],
  template: `
    <div class="flex flex-col items-center gap-6">
      <div class="flex items-center gap-6">
        <svg t0IconMorph pair="menu-close" [state]="second()" class="size-4" />
        <svg t0IconMorph pair="menu-close" [state]="second()" />
        <svg t0IconMorph pair="menu-close" [state]="second()" class="size-10 stroke-[1.5]" />
        <svg t0IconMorph pair="menu-close" [state]="second()" class="size-10 stroke-[3] text-muted-foreground" />
      </div>
      <button t0Button variant="outline" size="sm" (action)="second.set(!second())">Change state</button>
    </div>
  `,
})
export class IconMorphSizeDemo {
  protected readonly second = signal(false);
}
