import { Component } from '@angular/core';
import { LucideArrowUp } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-button-demo',
  imports: [Button, LucideArrowUp],
  template: `
    <div class="flex flex-wrap items-center gap-2 md:flex-row">
      <button t0Button variant="outline">Button</button>
      <button t0Button variant="outline" size="icon" aria-label="Submit">
        <svg lucideArrowUp />
      </button>
    </div>
  `,
})
export class ButtonDemo {}
