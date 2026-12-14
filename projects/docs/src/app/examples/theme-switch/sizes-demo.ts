import { Component, signal } from '@angular/core';
import { Card, CardContent } from '@/components/ui/card/card';
import { ThemeSwitch, type ThemeMode } from '@/components/ui/theme-switch/theme-switch';

@Component({
  selector: 'docs-theme-switch-sizes-demo',
  imports: [Card, CardContent, ThemeSwitch],
  template: `
    <div [class.dark]="mode() === 'dark'">
      <div t0Card>
        <div t0CardContent>
          <div class="flex items-center gap-3">
            <button t0ThemeSwitch [(mode)]="mode" variant="ghost" size="icon-xs" aria-label="Dark mode, extra small"></button>
            <button t0ThemeSwitch [(mode)]="mode" variant="ghost" size="icon-sm" aria-label="Dark mode, small"></button>
            <button t0ThemeSwitch [(mode)]="mode" aria-label="Dark mode, default"></button>
            <button t0ThemeSwitch [(mode)]="mode" variant="secondary" size="icon-lg" aria-label="Dark mode, large"></button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ThemeSwitchSizesDemo {
  protected readonly mode = signal<ThemeMode>('light');
}
