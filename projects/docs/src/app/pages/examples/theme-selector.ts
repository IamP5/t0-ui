import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { ThemeClasses } from '../../docs/preview/theme-classes';
import { THEMES, themeClass, type ActiveTheme, type ThemeName } from './themes';

// Upstream's ActiveThemeProvider keeps theme-<name> on <body> for the whole site. Here it stays
// while the examples page is shown, and ThemeClasses holds the rules of theme-classes.css.
@Component({
  selector: 'docs-theme-selector',
  imports: [PopupLazy, Select, SelectContent, SelectGroup, SelectGroupLabel, SelectItem, SelectTrigger, SelectValue, ThemeClasses],
  host: { class: 'flex items-center gap-2' },
  template: `
    <docs-theme-classes />
    <ng-container t0Select [items]="items" [value]="value()" (valueChange)="pick($event)">
      <button t0SelectTrigger aria-label="Theme" class="w-36"><span t0SelectValue placeholder="Select a theme"></span></button>
      <div t0SelectContent>
        <ng-container *t0PopupLazy>
          <div t0SelectGroup>
            <div t0SelectGroupLabel>Theme</div>
            @for (item of items; track item.value) {
              <div t0SelectItem [value]="item.value">{{ item.label }}</div>
            }
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ThemeSelector {
  protected readonly items = THEMES.map((theme) => ({ label: theme.label, value: theme.name }));

  readonly theme = signal<ActiveTheme>('default');
  protected readonly value = computed<ThemeName>(() => (this.theme() === 'default' ? 'neutral' : (this.theme() as ThemeName)));

  constructor() {
    const body = inject(DOCUMENT).body;
    effect((onCleanup) => {
      const name = themeClass(this.theme());
      body.classList.add(name);
      onCleanup(() => body.classList.remove(name));
    });
  }

  protected pick(value: unknown) {
    if (typeof value === 'string') this.theme.set(value as ThemeName);
  }
}
