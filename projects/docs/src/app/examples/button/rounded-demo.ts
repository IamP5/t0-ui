import { Component } from '@angular/core';
import { LucideArrowUp } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';

// Upstream's icon button has no name. It takes "Submit", the name button-demo gives the same arrow.
@Component({
  selector: 'docs-button-rounded-demo',
  imports: [Button, LucideArrowUp],
  template: `
    <div class="flex gap-2">
      <button t0Button class="rounded-full">Get Started</button>
      <button t0Button variant="outline" size="icon" class="rounded-full" aria-label="Submit">
        <svg lucideArrowUp />
      </button>
    </div>
  `,
})
export class ButtonRoundedDemo {}
