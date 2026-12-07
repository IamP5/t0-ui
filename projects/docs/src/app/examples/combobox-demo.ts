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
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-combobox-demo',
  imports: [
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxList,
    PopupLazy,
  ],
  template: `
    <ng-container t0Combobox [items]="frameworks">
      <div t0ComboboxInputGroup>
        <input t0ComboboxInput aria-label="Framework" placeholder="Select a framework" />
      </div>
      <div t0ComboboxContent>
        <ng-container *t0PopupLazy>
          <div t0ComboboxEmpty>No items found.</div>
          <div t0ComboboxList>
            @for (framework of frameworks; track framework) {
              <div t0ComboboxItem [value]="framework">{{ framework }}</div>
            }
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ComboboxDemo {
  protected readonly frameworks = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro'];
}
