import { Component } from '@angular/core';
import { LucideGlobe } from '@lucide/angular';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';
import { InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-combobox-input-group-demo',
  imports: [
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxGroup,
    ComboboxGroupLabel,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxList,
    InputGroupAddon,
    LucideGlobe,
  ],
  template: `
    <ng-container t0Combobox>
      <div t0ComboboxInputGroup>
        <input t0ComboboxInput aria-label="Timezone" placeholder="Select a timezone" />
        <div t0InputGroupAddon>
          <svg lucideGlobe></svg>
        </div>
      </div>
      <div t0ComboboxContent [alignOffset]="-28" class="w-60">
        <div t0ComboboxEmpty>No timezones found.</div>
        <div t0ComboboxList>
          @for (group of timezones; track group.value) {
            <div t0ComboboxGroup>
              <div t0ComboboxGroupLabel>{{ group.value }}</div>
              @for (item of group.items; track item) {
                <div t0ComboboxItem [value]="item">{{ item }}</div>
              }
            </div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class ComboboxInputGroupDemo {
  protected readonly timezones = [
    {
      value: 'Americas',
      items: [
        '(GMT-5) New York',
        '(GMT-8) Los Angeles',
        '(GMT-6) Chicago',
        '(GMT-5) Toronto',
        '(GMT-8) Vancouver',
        '(GMT-3) São Paulo',
      ],
    },
    {
      value: 'Europe',
      items: [
        '(GMT+0) London',
        '(GMT+1) Paris',
        '(GMT+1) Berlin',
        '(GMT+1) Rome',
        '(GMT+1) Madrid',
        '(GMT+1) Amsterdam',
      ],
    },
    {
      value: 'Asia/Pacific',
      items: [
        '(GMT+9) Tokyo',
        '(GMT+8) Shanghai',
        '(GMT+8) Singapore',
        '(GMT+4) Dubai',
        '(GMT+11) Sydney',
        '(GMT+9) Seoul',
      ],
    },
  ];
}
