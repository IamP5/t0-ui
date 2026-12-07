import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

// The trigger only. The dialog, the search and the Cmd+K shortcut are the command menu unit's.
@Component({
  selector: 'site-command-menu',
  imports: [Button],
  host: { class: 'contents' },
  template: `
    <button
      t0Button
      variant="outline"
      class="relative h-8 w-full justify-start rounded-lg border-none bg-muted pr-4 pl-3 text-foreground shadow-none hover:bg-muted/50 md:w-48 lg:w-40 xl:w-64 dark:bg-card"
    >
      <span class="hidden xl:inline-flex">Search documentation...</span>
      <span class="inline-flex xl:hidden">Search...</span>
    </button>
  `,
})
export class CommandMenu {}
