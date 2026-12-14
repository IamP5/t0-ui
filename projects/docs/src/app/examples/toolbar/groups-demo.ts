import { Component } from '@angular/core';
import { LucideClipboard, LucideCopy, LucideRedo, LucideScissors, LucideUndo } from '@lucide/angular';
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from '@/components/ui/toolbar/toolbar';

@Component({
  selector: 'docs-toolbar-groups-demo',
  imports: [
    LucideClipboard,
    LucideCopy,
    LucideRedo,
    LucideScissors,
    LucideUndo,
    Toolbar,
    ToolbarButton,
    ToolbarGroup,
    ToolbarSeparator,
  ],
  template: `
    <div t0Toolbar aria-label="Edit">
      <div t0ToolbarGroup aria-label="Clipboard">
        <button t0ToolbarButton size="icon-sm" aria-label="Cut"><svg lucideScissors /></button>
        <button t0ToolbarButton size="icon-sm" aria-label="Copy"><svg lucideCopy /></button>
        <button t0ToolbarButton size="icon-sm" aria-label="Paste"><svg lucideClipboard /></button>
      </div>
      <div t0ToolbarSeparator></div>
      <div t0ToolbarGroup disabled aria-label="History">
        <button t0ToolbarButton size="icon-sm" aria-label="Undo"><svg lucideUndo /></button>
        <button t0ToolbarButton size="icon-sm" aria-label="Redo"><svg lucideRedo /></button>
      </div>
    </div>
  `,
})
export class ToolbarGroupsDemo {}
