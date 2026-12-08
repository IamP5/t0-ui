import { Component } from '@angular/core';

// Upstream's trigger classes. The registry button draws a border and an open fill that upstream's new-york-v4
// button does not, so border-0 and aria-expanded:bg-transparent take them off.
export const TRIGGER_CLASS =
  'group/trigger extend-touch-target h-8 touch-manipulation items-center justify-start gap-2.5 border-0 p-0! hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 active:bg-transparent aria-expanded:bg-transparent dark:hover:bg-transparent';

// The inside of the trigger, drawn by the placeholder before the popover loads and by the popover's trigger after.
// The hamburger turns into a cross from the trigger's data-open, where upstream reads its open state.
@Component({
  selector: 'site-mobile-nav-label',
  host: { class: 'contents' },
  template: `
    <div class="relative flex h-8 w-4 items-center justify-center">
      <div class="relative size-4">
        <span
          class="absolute top-1 left-0 block h-0.5 w-4 bg-foreground transition-all duration-100 group-data-open/trigger:top-[0.4rem] group-data-open/trigger:-rotate-45"
        ></span>
        <span
          class="absolute top-2.5 left-0 block h-0.5 w-4 bg-foreground transition-all duration-100 group-data-open/trigger:top-[0.4rem] group-data-open/trigger:rotate-45"
        ></span>
      </div>
      <span class="sr-only">Toggle Menu</span>
    </div>
    <span class="flex h-8 items-center text-lg leading-none font-medium">Menu</span>
  `,
})
export class MobileNavLabel {}
