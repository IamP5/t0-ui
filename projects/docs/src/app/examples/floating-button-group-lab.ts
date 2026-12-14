import { Component, signal } from '@angular/core';
import { LucideStar } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
} from '@/components/ui/floating-button-group/floating-button-group';

@Component({
  selector: 'docs-floating-button-group-lab',
  imports: [Button, FloatingButtonGroup, FloatingButtonGroupItem, FloatingButtonGroupSeparator, LucideStar],
  template: `
    <div class="flex w-full flex-col items-start gap-6">
      @for (variant of variants; track variant) {
        <div t0FloatingButtonGroup [presenceEnter]="false" [attr.aria-label]="'Variant ' + variant">
          <button t0FloatingButtonGroupItem [variant]="variant">Press {{ variant }}</button>
          <div t0FloatingButtonGroupSeparator></div>
          <button t0FloatingButtonGroupItem [variant]="variant" size="icon-sm" [attr.aria-label]="'Star ' + variant">
            <svg lucideStar />
          </button>
        </div>
      }

      <div t0FloatingButtonGroup [presenceEnter]="false" aria-label="One item disabled">
        <button t0FloatingButtonGroupItem>Can press</button>
        <button t0FloatingButtonGroupItem disabled>Cannot press</button>
      </div>
      <div t0FloatingButtonGroup [presenceEnter]="false" disabled aria-label="Whole bar disabled">
        <button t0FloatingButtonGroupItem>Halt</button>
        <button t0FloatingButtonGroupItem>Go on</button>
      </div>

      <button t0Button variant="outline" (action)="shown.set(!shown())">{{ shown() ? 'Hide the bars' : 'Show the bars' }}</button>
      <div class="flex flex-wrap gap-6">
        @for (side of sides; track side) {
          <div t0FloatingButtonGroup [open]="shown()" [presenceEnter]="false" [side]="side" [attr.aria-label]="'From the ' + side">
            <button t0FloatingButtonGroupItem>Off {{ side }}</button>
            <button t0FloatingButtonGroupItem variant="default">On {{ side }}</button>
          </div>
        }
      </div>
    </div>
  `,
})
export class FloatingButtonGroupLab {
  protected readonly variants = ['ghost', 'outline', 'secondary', 'default', 'destructive'] as const;
  protected readonly sides = ['bottom', 'top', 'start', 'end'] as const;
  protected readonly shown = signal(true);
}
