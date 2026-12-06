import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-button-demo',
  imports: [Button],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <button t0Button type="button">Button</button>
      <button t0Button variant="outline" type="button">Outline</button>
      <button t0Button variant="outline" size="icon" type="button" aria-label="Add item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </div>
  `,
})
export class ButtonDemo {}
