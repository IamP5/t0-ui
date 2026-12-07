import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-tooltip-lab',
  imports: [Button, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2">
        @for (side of sides; track side) {
          <ng-container t0Tooltip>
            <button t0Button t0TooltipTrigger variant="outline" class="capitalize">{{ side }}</button>
            <div t0TooltipContent [side]="side">Add to library</div>
          </ng-container>
        }
      </div>
      <div class="flex flex-wrap gap-2">
        @for (align of aligns; track align) {
          <ng-container t0Tooltip>
            <button t0Button t0TooltipTrigger variant="outline" class="capitalize">{{ align }}</button>
            <div t0TooltipContent side="bottom" [align]="align">Lines up with the {{ align }} of the button</div>
          </ng-container>
        }
      </div>
      <div class="flex flex-wrap gap-2">
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" size="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <div t0TooltipContent>New file</div>
        </ng-container>
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline">Save</button>
          <div t0TooltipContent>
            Save changes
            <kbd data-slot="kbd" class="bg-background/20 px-1 font-sans">S</kbd>
          </div>
        </ng-container>
        <ng-container t0Tooltip [delay]="600">
          <button t0Button t0TooltipTrigger variant="outline">Delayed</button>
          <div t0TooltipContent>Waits 600 milliseconds</div>
        </ng-container>
      </div>
    </div>
  `,
})
export class TooltipLab {
  protected readonly sides = ['top', 'right', 'bottom', 'left'] as const;
  protected readonly aligns = ['start', 'center', 'end'] as const;
}
