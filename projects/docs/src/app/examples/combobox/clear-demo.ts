import { Component } from '@angular/core';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';

@Component({
  selector: 'docs-combobox-clear-demo',
  imports: [Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList],
  template: `
    <ng-container t0Combobox [items]="frameworks" defaultValue="Next.js">
      <div t0ComboboxInputGroup showClear>
        <input t0ComboboxInput aria-label="Framework" placeholder="Select a framework" />
      </div>
      <div t0ComboboxContent>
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
export class ComboboxClearDemo {
  protected readonly frameworks = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro'];
}
