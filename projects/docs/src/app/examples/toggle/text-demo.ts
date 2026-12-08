import { Component } from '@angular/core';
import { LucideItalic } from '@lucide/angular';
import { Toggle } from '@/components/ui/toggle/toggle';

@Component({
  selector: 'docs-toggle-text-demo',
  imports: [LucideItalic, Toggle],
  template: `
    <button t0Toggle aria-label="Toggle italic">
      <svg lucideItalic />
      Italic
    </button>
  `,
})
export class ToggleTextDemo {}
