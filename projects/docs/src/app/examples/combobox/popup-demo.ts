import { Component, signal } from '@angular/core';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from '@/components/ui/combobox/combobox';

@Component({
  selector: 'docs-combobox-popup-demo',
  imports: [
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxList,
    ComboboxTrigger,
    ComboboxValue,
  ],
  template: `
    <ng-container
      t0Combobox
      defaultValue=""
      [items]="countries"
      [(query)]="query"
      (beforeOpenChange)="$event.value && query.set('')"
      (openChangeComplete)="!$event && trigger.element.focus()"
    >
      <button
        t0ComboboxTrigger
        variant="outline"
        aria-label="Country"
        class="w-64 justify-between font-normal"
        #trigger="t0ComboboxTrigger"
      >
        <span t0ComboboxValue></span>
      </button>
      <div t0ComboboxContent [anchor]="trigger.element">
        <div t0ComboboxInputGroup [showTrigger]="false">
          <input t0ComboboxInput aria-label="Search countries" placeholder="Search" />
        </div>
        <div t0ComboboxEmpty>No items found.</div>
        <div t0ComboboxList>
          @for (country of countries; track country.code) {
            <div t0ComboboxItem [value]="country.value" [label]="country.label">{{ country.label }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class ComboboxPopupDemo {
  protected readonly query = signal('');
  protected readonly countries = [
    { code: '', value: '', label: 'Select country' },
    { code: 'ar', value: 'argentina', label: 'Argentina' },
    { code: 'au', value: 'australia', label: 'Australia' },
    { code: 'br', value: 'brazil', label: 'Brazil' },
    { code: 'ca', value: 'canada', label: 'Canada' },
    { code: 'cn', value: 'china', label: 'China' },
    { code: 'co', value: 'colombia', label: 'Colombia' },
    { code: 'eg', value: 'egypt', label: 'Egypt' },
    { code: 'fr', value: 'france', label: 'France' },
    { code: 'de', value: 'germany', label: 'Germany' },
    { code: 'it', value: 'italy', label: 'Italy' },
    { code: 'jp', value: 'japan', label: 'Japan' },
    { code: 'ke', value: 'kenya', label: 'Kenya' },
    { code: 'mx', value: 'mexico', label: 'Mexico' },
    { code: 'nz', value: 'new-zealand', label: 'New Zealand' },
    { code: 'ng', value: 'nigeria', label: 'Nigeria' },
    { code: 'za', value: 'south-africa', label: 'South Africa' },
    { code: 'kr', value: 'south-korea', label: 'South Korea' },
    { code: 'gb', value: 'united-kingdom', label: 'United Kingdom' },
    { code: 'us', value: 'united-states', label: 'United States' },
  ];
}
