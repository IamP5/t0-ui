import { Component, signal } from '@angular/core';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Switch } from '@/components/ui/switch/switch';
import { ThemeSwitch, type ThemeMode } from '@/components/ui/theme-switch/theme-switch';

@Component({
  selector: 'docs-theme-switch-demo',
  imports: [Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldGroup, FieldLabel, Input, Switch, ThemeSwitch],
  template: `
    <div [class.dark]="mode() === 'dark'" class="w-full max-w-sm">
      <div t0Card>
        <div t0CardHeader>
          <div t0CardTitle>Profile</div>
          <div t0CardDescription>This card is in {{ mode() }} mode.</div>
          <div t0CardAction>
            <button t0ThemeSwitch [(mode)]="mode"></button>
          </div>
        </div>
        <div t0CardContent>
          <div t0FieldGroup>
            <div t0Field>
              <label t0FieldLabel>Name</label>
              <input t0Input defaultValue="Ada Lovelace" />
            </div>
            <div t0Field orientation="horizontal">
              <label t0FieldLabel class="flex-1">Show my email</label>
              <button t0Switch defaultChecked></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ThemeSwitchDemo {
  protected readonly mode = signal<ThemeMode>('light');
}
