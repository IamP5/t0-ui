import { Component } from '@angular/core';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';

@Component({
  selector: 'docs-select-scrollable-demo',
  imports: [Select, SelectContent, SelectGroup, SelectGroupLabel, SelectItem, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select placeholder="Select a timezone">
      <button t0SelectTrigger aria-label="Timezone" class="w-full max-w-64">
        <span t0SelectValue></span>
      </button>
      <div t0SelectContent>
        @for (region of regions; track region.label) {
          <div t0SelectGroup>
            <div t0SelectGroupLabel>{{ region.label }}</div>
            @for (zone of region.zones; track zone.value) {
              <div t0SelectItem [value]="zone.value">{{ zone.label }}</div>
            }
          </div>
        }
      </div>
    </ng-container>
  `,
})
export class SelectScrollableDemo {
  protected readonly regions = [
    {
      label: 'North America',
      zones: [
        { label: 'Eastern Standard Time', value: 'est' },
        { label: 'Central Standard Time', value: 'cst' },
        { label: 'Mountain Standard Time', value: 'mst' },
        { label: 'Pacific Standard Time', value: 'pst' },
        { label: 'Alaska Standard Time', value: 'akst' },
        { label: 'Hawaii Standard Time', value: 'hst' },
      ],
    },
    {
      label: 'Europe & Africa',
      zones: [
        { label: 'Greenwich Mean Time', value: 'gmt' },
        { label: 'Central European Time', value: 'cet' },
        { label: 'Eastern European Time', value: 'eet' },
        { label: 'Western European Summer Time', value: 'west' },
        { label: 'Central Africa Time', value: 'cat' },
        { label: 'East Africa Time', value: 'eat' },
      ],
    },
    {
      label: 'Asia',
      zones: [
        { label: 'Moscow Time', value: 'msk' },
        { label: 'India Standard Time', value: 'ist' },
        { label: 'China Standard Time', value: 'cst_china' },
        { label: 'Japan Standard Time', value: 'jst' },
        { label: 'Korea Standard Time', value: 'kst' },
        { label: 'Indonesia Central Standard Time', value: 'ist_indonesia' },
      ],
    },
    {
      label: 'Australia & Pacific',
      zones: [
        { label: 'Australian Western Standard Time', value: 'awst' },
        { label: 'Australian Central Standard Time', value: 'acst' },
        { label: 'Australian Eastern Standard Time', value: 'aest' },
        { label: 'New Zealand Standard Time', value: 'nzst' },
        { label: 'Fiji Time', value: 'fjt' },
      ],
    },
    {
      label: 'South America',
      zones: [
        { label: 'Argentina Time', value: 'art' },
        { label: 'Bolivia Time', value: 'bot' },
        { label: 'Brasilia Time', value: 'brt' },
        { label: 'Chile Standard Time', value: 'clt' },
      ],
    },
  ];
}
