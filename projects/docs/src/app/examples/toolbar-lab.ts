import { Component, signal } from '@angular/core';
import { LucideBold, LucideItalic, LucideSearch, LucideStar } from '@lucide/angular';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import {
  Toolbar,
  ToolbarButton,
  ToolbarField,
  ToolbarGroup,
  ToolbarInput,
  ToolbarItem,
  ToolbarLink,
  ToolbarSeparator,
} from '@/components/ui/toolbar/toolbar';
import { Toggle } from '@/components/ui/toggle/toggle';

@Component({
  selector: 'docs-toolbar-lab',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    LucideBold,
    LucideItalic,
    LucideSearch,
    LucideStar,
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
    Toggle,
    ToggleGroup,
    ToggleGroupItem,
    Toolbar,
    ToolbarButton,
    ToolbarField,
    ToolbarGroup,
    ToolbarInput,
    ToolbarItem,
    ToolbarLink,
    ToolbarSeparator,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div class="flex flex-col items-start gap-6">
      @for (variant of variants; track variant) {
        <div t0Toolbar [attr.aria-label]="'Variant ' + variant">
          <button t0ToolbarButton [variant]="variant">Press {{ variant }}</button>
          <a t0ToolbarLink href="#" [variant]="variant">Follow {{ variant }}</a>
          <button t0ToolbarButton [variant]="variant" size="icon-sm" [attr.aria-label]="'Star ' + variant">
            <svg lucideStar />
          </button>
        </div>
      }

      <div t0Toolbar aria-label="Mixed controls">
        <button t0Toggle size="sm" aria-label="Pin"><svg lucideStar /></button>
        <div t0ToggleGroup size="sm" variant="outline" [spacing]="0" aria-label="Weight">
          <button t0ToggleGroupItem value="bold" aria-label="Heavy"><svg lucideBold /></button>
          <button t0ToggleGroupItem value="italic" aria-label="Slanted"><svg lucideItalic /></button>
        </div>
        <div t0ToolbarSeparator></div>
        <div t0SegmentedControl size="sm" defaultValue="day" aria-label="Range">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="day">Day</button>
          <button t0SegmentedControlItem value="week">Week</button>
        </div>
        <div t0ToolbarSeparator></div>
        <ng-container t0Tooltip>
          <button t0ToolbarButton t0TooltipTrigger>With a tooltip</button>
          <div t0TooltipContent>Saved a minute ago</div>
        </ng-container>
        <button t0ToolbarItem class="text-xs underline">Plain look</button>
      </div>

      <div t0Toolbar aria-label="Fields">
        <input t0ToolbarInput aria-label="Replace" placeholder="Replace..." [value]="text()" (input)="text.set($any($event.target).value)" />
        <div t0ToolbarSeparator></div>
        <div t0InputGroup class="h-7 w-44 has-[>textarea]:h-auto">
          <input t0InputGroupInput t0ToolbarField aria-label="Filter rows" placeholder="Filter rows..." />
          <div t0InputGroupAddon><svg lucideSearch /></div>
        </div>
        <input t0ToolbarInput aria-label="Locked field" value="Locked" disabled />
      </div>

      <div t0Toolbar [loop]="false" class="rounded-none border-0 p-0 shadow-none" aria-label="Plain bar that stops at the ends">
        <button t0ToolbarButton>First</button>
        <button t0ToolbarButton>Last</button>
      </div>

      <div class="flex items-start gap-6">
        <div t0Toolbar orientation="vertical" aria-label="Column">
          <div t0ToolbarGroup aria-label="Order">
            <button t0ToolbarButton>Raise</button>
            <button t0ToolbarButton>Lower</button>
          </div>
          <div t0ToolbarSeparator></div>
          <a t0ToolbarLink href="#">Help</a>
        </div>
        <div t0Toolbar disabled aria-label="Whole bar disabled">
          <button t0ToolbarButton>Halt</button>
          <a t0ToolbarLink href="#">Closed link</a>
          <input t0ToolbarInput aria-label="Closed field" value="Closed" />
        </div>
      </div>
    </div>
  `,
})
export class ToolbarLab {
  protected readonly variants = ['ghost', 'outline', 'secondary', 'default'] as const;
  protected readonly text = signal('');
}
