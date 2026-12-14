import { Component, signal } from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ThemeSwitch, type ThemeMode } from '@/components/ui/theme-switch/theme-switch';

@Component({
  selector: 'docs-theme-switch-lab',
  imports: [Button, LucideMoon, LucideSun, ThemeSwitch],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      @for (mode of modes; track mode) {
        <div class="flex flex-wrap items-center gap-3">
          @for (variant of variants; track variant) {
            <button t0ThemeSwitch [mode]="mode" [variant]="variant" [attr.aria-label]="'Dark mode ' + variant + '-' + mode"></button>
          }
          @for (size of sizes; track size) {
            <button t0ThemeSwitch [mode]="mode" [size]="size" [attr.aria-label]="'Dark mode ' + size + '-' + mode"></button>
          }
          <button t0ThemeSwitch [mode]="mode" disabled [attr.aria-label]="'Dark mode locked-' + mode"></button>
        </div>
      }

      <div class="flex items-center gap-3">
        Beside Lucide:
        <button t0Button variant="outline" size="icon" aria-label="Lucide sun"><svg lucideSun /></button>
        <button t0Button variant="outline" size="icon" aria-label="Lucide moon"><svg lucideMoon /></button>
      </div>

      <div [class.dark]="mode() === 'dark'" class="w-full">
        <div class="flex items-center justify-between rounded-xl border bg-background p-4 text-foreground">
          A panel in {{ mode() }} mode
          <button t0ThemeSwitch [(mode)]="mode" aria-label="Theme of the panel"></button>
        </div>
      </div>
    </div>
  `,
})
export class ThemeSwitchLab {
  protected readonly modes = ['light', 'dark'] as const;
  protected readonly variants = ['outline', 'secondary', 'ghost', 'default'] as const;
  protected readonly sizes = ['icon-xs', 'icon-sm', 'icon-lg'] as const;
  protected readonly mode = signal<ThemeMode>('light');
}
