import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-tooltip-sides-demo',
  imports: [Button, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <div class="flex flex-wrap gap-2">
      @for (side of sides; track side) {
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" class="w-fit capitalize">{{ side }}</button>
          <div t0TooltipContent [side]="side"><p>Add to library</p></div>
        </ng-container>
      }
    </div>
  `,
})
export class TooltipSidesDemo {
  protected readonly sides = ['left', 'top', 'bottom', 'right'] as const;
}
