import { Component, signal } from '@angular/core';
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { ThemeSwitch, type ThemeMode } from '@/components/ui/theme-switch/theme-switch';

@Component({
  selector: 'docs-theme-switch-demo',
  imports: [Card, CardAction, CardDescription, CardHeader, CardTitle, ThemeSwitch],
  template: `
    <div [class.dark]="mode() === 'dark'" class="w-full max-w-sm">
      <div t0Card>
        <div t0CardHeader>
          <div t0CardTitle>Appearance</div>
          <div t0CardDescription>This card is in {{ mode() }} mode.</div>
          <div t0CardAction>
            <button t0ThemeSwitch [(mode)]="mode"></button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ThemeSwitchDemo {
  protected readonly mode = signal<ThemeMode>('light');
}
