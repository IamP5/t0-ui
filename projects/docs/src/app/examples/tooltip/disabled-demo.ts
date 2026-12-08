import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-tooltip-disabled-demo',
  imports: [Button, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <ng-container t0Tooltip>
      <span t0TooltipTrigger class="inline-block w-fit">
        <button t0Button variant="outline" disabled>Disabled</button>
      </span>
      <div t0TooltipContent><p>This feature is currently unavailable</p></div>
    </ng-container>
  `,
})
export class TooltipDisabledDemo {}
