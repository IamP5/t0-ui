import { Component } from '@angular/core';
import { LucideItalic, LucideLetterB, LucideUnderline } from '@lucide/angular';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 'docs-toggle-group-vertical-demo',
  imports: [LucideItalic, LucideLetterB, LucideUnderline, ToggleGroup, ToggleGroupItem],
  template: `
    <div t0ToggleGroup multiple orientation="vertical" spacing="1" [defaultValue]="['bold', 'italic']" aria-label="Text style">
      <button t0ToggleGroupItem value="bold" aria-label="Toggle bold">
        <svg lucideLetterB />
      </button>
      <button t0ToggleGroupItem value="italic" aria-label="Toggle italic">
        <svg lucideItalic />
      </button>
      <button t0ToggleGroupItem value="underline" aria-label="Toggle underline">
        <svg lucideUnderline />
      </button>
    </div>
  `,
})
export class ToggleGroupVerticalDemo {}
