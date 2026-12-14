import { Component, signal } from '@angular/core';
import { LucideMaximize, LucideMinus, LucidePlus } from '@lucide/angular';
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
} from '@/components/ui/floating-button-group/floating-button-group';
import { Label } from '@/components/ui/label/label';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-floating-button-group-vertical-demo',
  imports: [
    FloatingButtonGroup,
    FloatingButtonGroupItem,
    FloatingButtonGroupSeparator,
    Label,
    LucideMaximize,
    LucideMinus,
    LucidePlus,
    Switch,
  ],
  template: `
    <div class="relative flex h-48 w-full max-w-sm items-center justify-center gap-2 overflow-hidden rounded-lg bg-muted">
      <button t0Switch id="map-controls" [(checked)]="shown"></button>
      <label t0Label for="map-controls">Map controls</label>
      <div
        t0FloatingButtonGroup
        orientation="vertical"
        side="end"
        [open]="shown()"
        [presenceEnter]="false"
        aria-label="Zoom and position"
        class="absolute inset-y-0 end-3 my-auto h-fit"
      >
        <button t0FloatingButtonGroupItem size="icon-sm" aria-label="Zoom in"><svg lucidePlus /></button>
        <button t0FloatingButtonGroupItem size="icon-sm" aria-label="Zoom out"><svg lucideMinus /></button>
        <div t0FloatingButtonGroupSeparator></div>
        <button t0FloatingButtonGroupItem size="icon-sm" aria-label="Fit the map"><svg lucideMaximize /></button>
      </div>
    </div>
  `,
})
export class FloatingButtonGroupVerticalDemo {
  protected readonly shown = signal(true);
}
