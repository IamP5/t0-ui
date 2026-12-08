import { Component, signal } from '@angular/core';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';

@Component({
  selector: 'docs-combobox-multiple-demo',
  imports: [
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxItem,
    ComboboxList,
  ],
  template: `
    <ng-container t0Combobox multiple [autoHighlight]="true" [items]="frameworks" [(value)]="values">
      <div t0ComboboxChips #chips class="w-full max-w-xs">
        @for (value of values(); track value) {
          <span t0ComboboxChip [value]="value">{{ value }}</span>
        }
        <input t0ComboboxChipsInput aria-label="Frameworks" />
      </div>
      <div t0ComboboxContent [anchor]="chips">
        <div t0ComboboxEmpty>No items found.</div>
        <div t0ComboboxList>
          @for (framework of frameworks; track framework) {
            <div t0ComboboxItem [value]="framework">{{ framework }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class ComboboxMultipleDemo {
  protected readonly frameworks = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro'];
  protected readonly values = signal<string[]>(['Next.js']);
}
