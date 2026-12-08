import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { Kbd, KbdGroup } from '@/components/ui/kbd/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-kbd-tooltip-demo',
  imports: [Button, ButtonGroup, Kbd, KbdGroup, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <div class="flex flex-wrap gap-4">
      <div t0ButtonGroup aria-label="Document actions">
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" type="button">Save</button>
          <div t0TooltipContent>Save Changes <kbd t0Kbd>S</kbd></div>
        </ng-container>
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" type="button">Print</button>
          <div t0TooltipContent>
            Print Document
            <kbd t0KbdGroup>
              <kbd t0Kbd>Ctrl</kbd>
              <kbd t0Kbd>P</kbd>
            </kbd>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class KbdTooltipDemo {}
