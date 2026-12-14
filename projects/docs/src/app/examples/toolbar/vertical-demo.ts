import { Component } from '@angular/core';
import { LucideMousePointer2, LucidePencil, LucideSquare, LucideTrash2 } from '@lucide/angular';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@/components/ui/toolbar/toolbar';

@Component({
  selector: 'docs-toolbar-vertical-demo',
  imports: [
    LucideMousePointer2,
    LucidePencil,
    LucideSquare,
    LucideTrash2,
    ToggleGroup,
    ToggleGroupItem,
    Toolbar,
    ToolbarButton,
    ToolbarSeparator,
  ],
  template: `
    <div t0Toolbar orientation="vertical" aria-label="Canvas">
      <div
        t0ToggleGroup
        orientation="vertical"
        size="sm"
        [spacing]="1"
        [defaultValue]="['select']"
        [deselectable]="false"
        aria-label="Tool"
      >
        <button t0ToggleGroupItem value="select" aria-label="Select"><svg lucideMousePointer2 /></button>
        <button t0ToggleGroupItem value="draw" aria-label="Draw"><svg lucidePencil /></button>
        <button t0ToggleGroupItem value="shape" aria-label="Shape"><svg lucideSquare /></button>
      </div>
      <div t0ToolbarSeparator></div>
      <button t0ToolbarButton size="icon-sm" aria-label="Delete"><svg lucideTrash2 /></button>
    </div>
  `,
})
export class ToolbarVerticalDemo {}
