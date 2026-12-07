import { Component } from '@angular/core';
import { LucidePlus, LucideSearch } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 't0-catalog-toolbar',
  imports: [Button, InputGroup, InputGroupAddon, InputGroupInput, LucidePlus, LucideSearch, ToggleGroup, ToggleGroupItem],
  template: `
    <div class="flex items-center gap-3">
      <div t0InputGroup class="flex-1">
        <div t0InputGroupAddon><svg lucideSearch /></div>
        <input t0InputGroupInput aria-label="Search the catalog" placeholder="Search releases or catalog..." />
      </div>
      <button t0Button><svg lucidePlus />Upload New Release</button>
      <div t0ToggleGroup variant="outline" aria-label="Catalog view" [defaultValue]="['releases']">
        <button t0ToggleGroupItem value="all-tracks">All Tracks</button>
        <button t0ToggleGroupItem value="releases">Releases</button>
        <button t0ToggleGroupItem value="top-earners">Top Earners</button>
      </div>
    </div>
  `,
})
export class CatalogToolbar {}
