import { Component } from '@angular/core';
import { LucideCircleFadingArrowUp } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';

// Upstream's icon button has no name. This one is named for its glyph, so a reader and an agent can use it.
@Component({
  selector: 'docs-button-icon-demo',
  imports: [Button, LucideCircleFadingArrowUp],
  template: `
    <button t0Button variant="outline" size="icon" aria-label="Upgrade">
      <svg lucideCircleFadingArrowUp />
    </button>
  `,
})
export class ButtonIconDemo {}
