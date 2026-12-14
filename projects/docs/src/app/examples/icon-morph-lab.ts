import { Component, signal } from '@angular/core';
import { LucideArrowRight, LucideCheck, LucideChevronDown, LucideChevronUp, LucideMenu, LucideMinus, LucidePause, LucidePlay, LucidePlus, LucideX } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { IconMorph } from '@/components/ui/icon-morph/icon-morph';

@Component({
  selector: 'docs-icon-morph-lab',
  imports: [
    Button,
    IconMorph,
    LucideArrowRight,
    LucideCheck,
    LucideChevronDown,
    LucideChevronUp,
    LucideMenu,
    LucideMinus,
    LucidePause,
    LucidePlay,
    LucidePlus,
    LucideX,
  ],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <button t0Button variant="secondary" (action)="second.set(!second())">Change state</button>

      <div class="flex flex-wrap gap-6">
        @for (pair of pairs; track pair) {
          <div class="flex flex-col items-center gap-3">
            <svg t0IconMorph [pair]="pair" class="size-12" />
            <svg t0IconMorph [pair]="pair" [state]="second()" class="size-12" />
            <svg t0IconMorph [pair]="pair" state class="size-12" />
            {{ pair }}
          </div>
        }
      </div>

      <p>The same signs in Lucide, to compare the weight:</p>
      <div class="flex flex-wrap gap-3">
        <svg lucideMenu class="size-12" /><svg lucideX class="size-12" /><svg lucidePlus class="size-12" />
        <svg lucideMinus class="size-12" /><svg lucidePlay class="size-12" /><svg lucidePause class="size-12" />
        <svg lucideChevronDown class="size-12" /><svg lucideChevronUp class="size-12" />
        <svg lucideArrowRight class="size-12" /><svg lucideCheck class="size-12" />
      </div>

      <div class="flex flex-wrap items-center gap-3">
        @for (size of sizes; track size) {
          <button t0Button variant="outline" [size]="size">
            <svg t0IconMorph pair="plus-close" [state]="second()" data-icon="inline-start" /> Filter {{ size }}
          </button>
        }
      </div>

      <div class="flex flex-wrap items-center gap-3">
        @for (variant of variants; track variant) {
          <button t0Button [variant]="variant" size="icon" [attr.aria-label]="'Menu ' + variant">
            <svg t0IconMorph pair="menu-close" [state]="second()" />
          </button>
        }
      </div>
    </div>
  `,
})
export class IconMorphLab {
  protected readonly pairs = [
    'menu-close',
    'plus-minus',
    'plus-close',
    'play-pause',
    'chevron-down-up',
    'arrow-right-check',
  ] as const;
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive'] as const;
  protected readonly second = signal(false);
}
