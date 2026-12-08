import { Component } from '@angular/core';
import { LucideItalic, LucideLetterB, LucideUnderline } from '@lucide/angular';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 'docs-toggle-group-disabled-demo',
  imports: [LucideItalic, LucideLetterB, LucideUnderline, ToggleGroup, ToggleGroupItem],
  template: `
    <div t0ToggleGroup disabled aria-label="Text formatting">
      <button t0ToggleGroupItem value="bold" aria-label="Toggle bold">
        <svg lucideLetterB />
      </button>
      <button t0ToggleGroupItem value="italic" aria-label="Toggle italic">
        <svg lucideItalic />
      </button>
      <button t0ToggleGroupItem value="strikethrough" aria-label="Toggle strikethrough">
        <svg lucideUnderline />
      </button>
    </div>
  `,
})
export class ToggleGroupDisabledDemo {}
