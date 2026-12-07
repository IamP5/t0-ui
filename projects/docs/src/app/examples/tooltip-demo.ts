import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-tooltip-demo',
  imports: [Button, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <ng-container t0Tooltip>
      <button t0Button t0TooltipTrigger variant="outline" type="button">Hover</button>
      <div t0TooltipContent><p>Add to library</p></div>
    </ng-container>
  `,
})
export class TooltipDemo {}
