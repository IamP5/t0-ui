import { Component } from '@angular/core';
import { LucideSave } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Kbd } from '@/components/ui/kbd/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-tooltip-keyboard-demo',
  imports: [Button, Kbd, LucideSave, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <ng-container t0Tooltip>
      <button t0Button t0TooltipTrigger variant="outline" size="icon-sm">
        <svg lucideSave></svg>
      </button>
      <div t0TooltipContent>Save Changes <kbd t0Kbd>S</kbd></div>
    </ng-container>
  `,
})
export class TooltipKeyboardDemo {}
