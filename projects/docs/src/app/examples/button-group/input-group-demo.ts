import { Component, signal } from '@angular/core';
import { LucideAudioLines, LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

// Upstream renders the input group button as the tooltip's trigger. Here both directives share the
// button element. `dark:hover:bg-muted/50` is the ghost button's own hover, written out so that
// scripts/class-override.ts sees the destructive variant's hover replaced.
@Component({
  selector: 'docs-button-group-input-group-demo',
  imports: [
    Button,
    ButtonGroup,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    LucideAudioLines,
    LucidePlus,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div t0ButtonGroup class="[--radius:9999rem]">
      <div t0ButtonGroup>
        <button t0Button variant="outline" size="icon" aria-label="Add"><svg lucidePlus /></button>
      </div>
      <div t0ButtonGroup>
        <div t0InputGroup>
          <input
            t0InputGroupInput
            aria-label="Message"
            [placeholder]="voiceEnabled() ? 'Record and send audio...' : 'Send a message...'"
            [disabled]="voiceEnabled()"
          />
          <div t0InputGroupAddon align="inline-end">
            <ng-container t0Tooltip>
              <button
                t0InputGroupButton
                t0TooltipTrigger
                size="icon-xs"
                aria-label="Voice Mode"
                [attr.data-active]="voiceEnabled()"
                [attr.aria-pressed]="voiceEnabled()"
                class="dark:hover:bg-muted/50 data-[active=true]:bg-orange-100 data-[active=true]:text-orange-700 dark:data-[active=true]:bg-orange-800 dark:data-[active=true]:text-orange-100"
                (click)="voiceEnabled.set(!voiceEnabled())"
              >
                <svg lucideAudioLines />
              </button>
              <div t0TooltipContent>Voice Mode</div>
            </ng-container>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ButtonGroupInputGroupDemo {
  protected readonly voiceEnabled = signal(false);
}
