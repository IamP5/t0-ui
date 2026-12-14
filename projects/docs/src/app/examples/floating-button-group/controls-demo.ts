import { Component } from '@angular/core';
import { LucideBold, LucideChevronDown, LucideItalic, LucideUnderline } from '@lucide/angular';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
} from '@/components/ui/floating-button-group/floating-button-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { ToolbarItem } from '@/components/ui/toolbar/toolbar';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-floating-button-group-controls-demo',
  imports: [
    FloatingButtonGroup,
    FloatingButtonGroupItem,
    FloatingButtonGroupSeparator,
    LucideBold,
    LucideChevronDown,
    LucideItalic,
    LucideUnderline,
    Menu,
    MenuContent,
    MenuItem,
    MenuTrigger,
    PopupLazy,
    ToggleGroup,
    ToggleGroupItem,
    ToolbarItem,
  ],
  template: `
    <div t0FloatingButtonGroup [presenceEnter]="false" aria-label="Selected text">
      <ng-container t0Menu>
        <button t0MenuTrigger t0ToolbarItem variant="ghost" size="sm">
          Paragraph <svg lucideChevronDown data-icon="inline-end" />
        </button>
        <div t0MenuContent align="start">
          <ng-container *t0PopupLazy>
            <div t0MenuItem value="paragraph">Paragraph</div>
            <div t0MenuItem value="heading">Heading</div>
            <div t0MenuItem value="quote">Quote</div>
          </ng-container>
        </div>
      </ng-container>
      <div t0FloatingButtonGroupSeparator></div>
      <div t0ToggleGroup multiple size="sm" [spacing]="1" [defaultValue]="['bold']" aria-label="Text style">
        <button t0ToggleGroupItem value="bold" aria-label="Bold"><svg lucideBold /></button>
        <button t0ToggleGroupItem value="italic" aria-label="Italic"><svg lucideItalic /></button>
        <button t0ToggleGroupItem value="underline" aria-label="Underline"><svg lucideUnderline /></button>
      </div>
      <div t0FloatingButtonGroupSeparator></div>
      <button t0FloatingButtonGroupItem>Comment</button>
    </div>
  `,
})
export class FloatingButtonGroupControlsDemo {}
