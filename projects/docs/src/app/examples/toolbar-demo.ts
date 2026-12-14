import { Component } from '@angular/core';
import { LucideBold, LucideItalic, LucideLink, LucideMessageSquare, LucideUnderline } from '@lucide/angular';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@/components/ui/toolbar/toolbar';

@Component({
  selector: 'docs-toolbar-demo',
  imports: [
    LucideBold,
    LucideItalic,
    LucideLink,
    LucideMessageSquare,
    LucideUnderline,
    ToggleGroup,
    ToggleGroupItem,
    Toolbar,
    ToolbarButton,
    ToolbarSeparator,
  ],
  template: `
    <div t0Toolbar aria-label="Formatting">
      <div t0ToggleGroup multiple size="sm" [spacing]="1" [defaultValue]="['bold']" aria-label="Text style">
        <button t0ToggleGroupItem value="bold" aria-label="Bold"><svg lucideBold /></button>
        <button t0ToggleGroupItem value="italic" aria-label="Italic"><svg lucideItalic /></button>
        <button t0ToggleGroupItem value="underline" aria-label="Underline"><svg lucideUnderline /></button>
      </div>
      <div t0ToolbarSeparator></div>
      <button t0ToolbarButton size="icon-sm" aria-label="Insert link"><svg lucideLink /></button>
      <button t0ToolbarButton><svg lucideMessageSquare data-icon="inline-start" /> Comment</button>
    </div>
  `,
})
export class ToolbarDemo {}
