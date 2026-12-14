import { Component } from '@angular/core';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxHighlight,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';

@Component({
  selector: 'docs-combobox-highlight-demo',
  imports: [Combobox, ComboboxContent, ComboboxEmpty, ComboboxHighlight, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList],
  template: `
    <ng-container t0Combobox [autoHighlight]="true" [items]="timezones">
      <div t0ComboboxInputGroup class="w-full max-w-60">
        <input t0ComboboxInput placeholder="Select a time zone" aria-label="Time zone" />
      </div>
      <div t0ComboboxContent>
        <div t0ComboboxEmpty>No time zones found.</div>
        <div t0ComboboxList>
          <span t0ComboboxHighlight></span>
          @for (timezone of timezones; track timezone) {
            <div t0ComboboxItem [value]="timezone">{{ timezone }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class ComboboxHighlightDemo {
  protected readonly timezones = ['Amsterdam', 'Auckland', 'Berlin', 'Istanbul', 'Lisbon', 'London', 'New York', 'Tokyo'];
}
