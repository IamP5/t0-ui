import { Component } from '@angular/core';
import { LucideArrowDown, LucideArrowUp } from '@lucide/angular';
import { Toolbar, ToolbarButton, ToolbarInput, ToolbarSeparator } from '@/components/ui/toolbar/toolbar';

@Component({
  selector: 'docs-toolbar-fields-demo',
  imports: [LucideArrowDown, LucideArrowUp, Toolbar, ToolbarButton, ToolbarInput, ToolbarSeparator],
  template: `
    <div t0Toolbar aria-label="Search the page">
      <input t0ToolbarInput aria-label="Find" placeholder="Find..." />
      <button t0ToolbarButton size="icon-sm" aria-label="Previous match"><svg lucideArrowUp /></button>
      <button t0ToolbarButton size="icon-sm" aria-label="Next match"><svg lucideArrowDown /></button>
      <div t0ToolbarSeparator></div>
      <button t0ToolbarButton>Done</button>
    </div>
  `,
})
export class ToolbarFieldsDemo {}
