import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

// The trigger only. The full-screen menu and the open state are the mobile nav unit's.
@Component({
  selector: 'site-mobile-nav',
  imports: [Button],
  template: `
    <button
      t0Button
      variant="ghost"
      class="extend-touch-target h-8 touch-manipulation items-center justify-start gap-2.5 border-0 p-0! hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 active:bg-transparent dark:hover:bg-transparent"
    >
      <div class="relative flex h-8 w-4 items-center justify-center">
        <div class="relative size-4">
          <span class="absolute top-1 left-0 block h-0.5 w-4 bg-foreground"></span>
          <span class="absolute top-2.5 left-0 block h-0.5 w-4 bg-foreground"></span>
        </div>
        <span class="sr-only">Toggle Menu</span>
      </div>
      <span class="flex h-8 items-center text-lg leading-none font-medium">Menu</span>
    </button>
  `,
})
export class MobileNav {}
