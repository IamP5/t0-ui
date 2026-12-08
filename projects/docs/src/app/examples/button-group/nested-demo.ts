import { Component } from '@angular/core';
import { LucideAudioLines, LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

// Upstream renders the addon as the tooltip's trigger. Here both directives share the addon element.
@Component({
  selector: 'docs-button-group-nested-demo',
  imports: [
    Button,
    ButtonGroup,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    LucideAudioLines,
    LucidePlus,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div t0ButtonGroup>
      <div t0ButtonGroup>
        <button t0Button variant="outline" size="icon" aria-label="Add"><svg lucidePlus /></button>
      </div>
      <div t0ButtonGroup>
        <div t0InputGroup>
          <input t0InputGroupInput aria-label="Message" placeholder="Send a message..." />
          <ng-container t0Tooltip>
            <div t0InputGroupAddon t0TooltipTrigger align="inline-end"><svg lucideAudioLines /></div>
            <div t0TooltipContent>Voice Mode</div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
})
export class ButtonGroupNestedDemo {}
