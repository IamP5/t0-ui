import { Component } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Bubble, BubbleContent, BubbleReactions } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-bubble-tooltip-demo',
  imports: [Bubble, BubbleContent, BubbleReactions, Button, LucideCheck, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4 py-12">
      <div t0Bubble variant="secondary">
        <div t0BubbleContent>Did you remove the stale route?</div>
      </div>
      <div t0Bubble align="end">
        <div t0BubbleContent>Yes, removed it from the registry.</div>
        <div t0BubbleReactions>
          <ng-container t0Tooltip>
            <button t0Button t0TooltipTrigger variant="ghost" size="icon-xs">
              <svg lucideCheck></svg>
            </button>
            <div t0TooltipContent>Read on Jan 5, 2026 at 4:32 PM</div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
})
export class BubbleTooltipDemo {}
