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
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 'docs-combobox-custom-demo',
  imports: [
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxList,
    Item,
    ItemContent,
    ItemDescription,
    ItemTitle,
  ],
  template: `
    <ng-container t0Combobox [items]="countries">
      <div t0ComboboxInputGroup>
        <input t0ComboboxInput aria-label="Country" placeholder="Search countries..." />
      </div>
      <div t0ComboboxContent>
        <div t0ComboboxEmpty>No countries found.</div>
        <div t0ComboboxList>
          @for (country of countries; track country.code) {
            <div t0ComboboxItem [value]="country.value" [label]="country.label">
              <div t0Item size="xs" class="p-0">
                <div t0ItemContent>
                  <div t0ItemTitle class="whitespace-nowrap">{{ country.label }}</div>
                  <p t0ItemDescription>{{ country.continent }} ({{ country.code }})</p>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class ComboboxCustomDemo {
  protected readonly countries = [
    { code: 'ar', value: 'argentina', label: 'Argentina', continent: 'South America' },
    { code: 'au', value: 'australia', label: 'Australia', continent: 'Oceania' },
    { code: 'br', value: 'brazil', label: 'Brazil', continent: 'South America' },
    { code: 'ca', value: 'canada', label: 'Canada', continent: 'North America' },
    { code: 'cn', value: 'china', label: 'China', continent: 'Asia' },
    { code: 'co', value: 'colombia', label: 'Colombia', continent: 'South America' },
    { code: 'eg', value: 'egypt', label: 'Egypt', continent: 'Africa' },
    { code: 'fr', value: 'france', label: 'France', continent: 'Europe' },
    { code: 'de', value: 'germany', label: 'Germany', continent: 'Europe' },
    { code: 'it', value: 'italy', label: 'Italy', continent: 'Europe' },
    { code: 'jp', value: 'japan', label: 'Japan', continent: 'Asia' },
    { code: 'ke', value: 'kenya', label: 'Kenya', continent: 'Africa' },
    { code: 'mx', value: 'mexico', label: 'Mexico', continent: 'North America' },
    { code: 'nz', value: 'new-zealand', label: 'New Zealand', continent: 'Oceania' },
    { code: 'ng', value: 'nigeria', label: 'Nigeria', continent: 'Africa' },
    { code: 'za', value: 'south-africa', label: 'South Africa', continent: 'Africa' },
    { code: 'kr', value: 'south-korea', label: 'South Korea', continent: 'Asia' },
    { code: 'gb', value: 'united-kingdom', label: 'United Kingdom', continent: 'Europe' },
    { code: 'us', value: 'united-states', label: 'United States', continent: 'North America' },
  ];
}
