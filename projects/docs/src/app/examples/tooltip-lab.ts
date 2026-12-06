import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-tooltip-lab',
  imports: [Button, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <div class="flex flex-wrap gap-2">
      @for (side of sides; track side) {
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline">{{ side }}</button>
          <div t0TooltipContent [side]="side">Add to library</div>
        </ng-container>
      }
      <ng-container t0Tooltip>
        <button t0Button t0TooltipTrigger variant="outline" size="icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        <div t0TooltipContent>New file</div>
      </ng-container>
    </div>
  `,
})
export class TooltipLab {
  protected readonly sides = ['top', 'right', 'bottom', 'left'] as const;
}
