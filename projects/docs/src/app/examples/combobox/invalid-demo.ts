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
  selector: 'docs-combobox-invalid-demo',
  imports: [Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList],
  template: `
    <ng-container t0Combobox [items]="frameworks">
      <div t0ComboboxInputGroup>
        <input t0ComboboxInput aria-label="Framework" placeholder="Select a framework" aria-invalid="true" />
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
export class ComboboxInvalidDemo {
  protected readonly frameworks = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro'];
}
