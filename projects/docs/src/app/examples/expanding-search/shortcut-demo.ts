import { Component, viewChild } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { useShortcut } from '@ui-sdk/angular/shortcuts';
import {
  ExpandingSearch,
  ExpandingSearchInput,
  ExpandingSearchTrigger,
} from '@/components/ui/expanding-search/expanding-search';
import { InputGroupAddon } from '@/components/ui/input-group/input-group';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-expanding-search-shortcut-demo',
  imports: [ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger, InputGroupAddon, Kbd, LucideSearch],
  template: `
    <div class="flex items-center gap-3">
      <div t0ExpandingSearch aria-label="Search the docs">
        <button t0ExpandingSearchTrigger aria-keyshortcuts="/"><svg lucideSearch /></button>
        <input t0ExpandingSearchInput type="search" placeholder="Search the docs" autocomplete="off" />
        <div t0InputGroupAddon align="inline-end"><kbd t0Kbd>Esc</kbd></div>
      </div>
      <p class="text-sm text-muted-foreground">Press <kbd t0Kbd>/</kbd></p>
    </div>
  `,
})
export class ExpandingSearchShortcutDemo {
  private readonly search = viewChild.required(ExpandingSearch);

  constructor() {
    useShortcut('/', () => this.search().expand());
  }
}
