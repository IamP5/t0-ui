import { Component } from '@angular/core';
import { LucideBold, LucideItalic } from '@lucide/angular';
import { Toggle } from '@/components/ui/toggle/toggle';

@Component({
  selector: 'docs-toggle-outline-demo',
  imports: [LucideBold, LucideItalic, Toggle],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <button t0Toggle variant="outline" aria-label="Toggle italic">
        <svg lucideItalic />
        Italic
      </button>
      <button t0Toggle variant="outline" aria-label="Toggle bold">
        <svg lucideBold />
        Bold
      </button>
    </div>
  `,
})
export class ToggleOutlineDemo {}
