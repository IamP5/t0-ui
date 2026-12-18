import { Component } from '@angular/core';
import { MorphSelectContent } from '@/components/ui/morph-select/morph-select';
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'docs-morph-select-groups-demo',
  imports: [MorphSelectContent, Select, SelectGroup, SelectGroupLabel, SelectItem, SelectSeparator, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select placeholder="Select a region">
      <button t0SelectTrigger aria-label="Region" class="w-56"><span t0SelectValue></span></button>
      <div t0MorphSelectContent>
        @for (group of groups; track group.name; let last = $last) {
          <div t0SelectGroup>
            <div t0SelectGroupLabel>{{ group.name }}</div>
            @for (region of group.regions; track region) {
              <div t0SelectItem [value]="region">{{ region }}</div>
            }
          </div>
          @if (!last) {
            <div t0SelectSeparator></div>
          }
        }
      </div>
    </ng-container>
  `,
})
export class MorphSelectGroupsDemo {
  protected readonly groups = [
    { name: 'Americas', regions: ['Oregon', 'São Paulo', 'Virginia'] },
    { name: 'Europe', regions: ['Dublin', 'Frankfurt'] },
  ];
}
