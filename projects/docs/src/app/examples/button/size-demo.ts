import { Component } from '@angular/core';
import { LucideArrowUpRight } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';

// Upstream names all four icon buttons "Submit". Each name here says its size, so an agent can tell
// them apart (K5). "Small" alone would name "Extra Small" too, so that button is "Small size".
@Component({
  selector: 'docs-button-size-demo',
  imports: [Button, LucideArrowUpRight],
  template: `
    <div class="flex flex-col items-start gap-8 sm:flex-row">
      <div class="flex items-start gap-2">
        <button t0Button size="xs" variant="outline">Extra Small</button>
        <button t0Button size="icon-xs" aria-label="Submit XS" variant="outline">
          <svg lucideArrowUpRight />
        </button>
      </div>
      <div class="flex items-start gap-2">
        <button t0Button size="sm" variant="outline" aria-label="Small size">Small</button>
        <button t0Button size="icon-sm" aria-label="Submit SM" variant="outline">
          <svg lucideArrowUpRight />
        </button>
      </div>
      <div class="flex items-start gap-2">
        <button t0Button variant="outline">Default</button>
        <button t0Button size="icon" aria-label="Submit MD" variant="outline">
          <svg lucideArrowUpRight />
        </button>
      </div>
      <div class="flex items-start gap-2">
        <button t0Button variant="outline" size="lg">Large</button>
        <button t0Button size="icon-lg" aria-label="Submit LG" variant="outline">
          <svg lucideArrowUpRight />
        </button>
      </div>
    </div>
  `,
})
export class ButtonSizeDemo {}
