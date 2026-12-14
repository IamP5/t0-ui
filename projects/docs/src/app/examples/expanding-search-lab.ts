import { Component, signal } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  ExpandingSearch,
  ExpandingSearchInput,
  ExpandingSearchTrigger,
} from '@/components/ui/expanding-search/expanding-search';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-expanding-search-lab',
  imports: [
    Button,
    ExpandingSearch,
    ExpandingSearchInput,
    ExpandingSearchTrigger,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    Kbd,
    LucideSearch,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col items-start gap-4">
      <div class="flex items-center gap-2">
        <div t0ExpandingSearch aria-label="Files">
          <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
          <input t0ExpandingSearchInput type="search" placeholder="Files" />
        </div>
        <button t0Button variant="outline" size="icon" aria-label="An outline button"><svg lucideSearch /></button>
        <div t0ExpandingSearch aria-label="Locked">
          <button t0ExpandingSearchTrigger disabled><svg lucideSearch /></button>
          <input t0ExpandingSearchInput type="search" placeholder="Locked" />
        </div>
      </div>

      <div t0ExpandingSearch defaultOpen aria-label="Notes">
        <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
        <input t0ExpandingSearchInput type="search" placeholder="Notes" />
        <div t0InputGroupAddon align="inline-end"><kbd t0Kbd>Esc</kbd></div>
      </div>

      <div t0InputGroup class="w-64">
        <input t0InputGroupInput type="search" aria-label="Input group" placeholder="Input group" />
        <div t0InputGroupAddon><svg lucideSearch /></div>
        <div t0InputGroupAddon align="inline-end"><kbd t0Kbd>Esc</kbd></div>
      </div>

      <div class="flex w-40 items-center gap-2">
        <div t0ExpandingSearch defaultOpen aria-label="Long text">
          <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
          <input t0ExpandingSearchInput type="search" defaultValue="More text than there is room for" />
        </div>
        <button t0Button variant="outline">Next</button>
      </div>

      <div class="flex w-full items-center gap-2">
        <div t0ExpandingSearch [(open)]="open" aria-label="People">
          <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
          <input t0ExpandingSearchInput type="search" class="w-screen" placeholder="People" />
        </div>
        <button t0Button variant="outline" (action)="open.set(!open())">Toggle</button>
      </div>
    </div>
  `,
})
export class ExpandingSearchLab {
  protected readonly open = signal(false);
}
