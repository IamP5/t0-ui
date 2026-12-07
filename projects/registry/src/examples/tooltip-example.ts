import { Component } from '@angular/core';
import { LucideInfo } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Example, ExampleWrapper } from '@/components/example';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 't0-tooltip-example',
  imports: [Button, ButtonPrimitive, Example, ExampleWrapper, LucideInfo, Tooltip, TooltipContent, TooltipTrigger],
  template: `
    <div t0ExampleWrapper>
      <div t0Example title="Basic">
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" class="w-fit" aria-label="Show Tooltip, basic">Show Tooltip</button>
          <div t0TooltipContent>
            <p>Add to library</p>
          </div>
        </ng-container>
      </div>

      <div t0Example title="Sides">
        <div class="flex flex-wrap gap-2">
          @for (side of sides; track side) {
            <ng-container t0Tooltip>
              <button t0Button t0TooltipTrigger variant="outline" class="w-fit capitalize">{{ side }}</button>
              <div t0TooltipContent [side]="side">
                <p>Add to library</p>
              </div>
            </ng-container>
          }
        </div>
      </div>

      <div t0Example title="With Icon">
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="ghost" size="icon">
            <svg lucideInfo />
            <span class="sr-only">Info</span>
          </button>
          <div t0TooltipContent>
            <p>Additional information</p>
          </div>
        </ng-container>
      </div>

      <div t0Example title="Long Content">
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" class="w-fit" aria-label="Show Tooltip, long content">Show Tooltip</button>
          <div t0TooltipContent>
            To learn more about how this works, check out the docs. If you have any questions, please reach out to us.
          </div>
        </ng-container>
      </div>

      <div t0Example title="Disabled">
        <ng-container t0Tooltip>
          <span t0TooltipTrigger class="inline-block w-fit" aria-label="Disabled, with tooltip">
            <button t0Button variant="outline" disabled>Disabled</button>
          </span>
          <div t0TooltipContent>
            <p>This feature is currently unavailable</p>
          </div>
        </ng-container>
      </div>

      <div t0Example title="On Link">
        <ng-container t0Tooltip>
          <a
            uiButton
            t0TooltipTrigger
            href="#"
            class="w-fit text-sm text-primary underline-offset-4 hover:underline"
            (click)="$event.preventDefault()"
          >
            Learn more
          </a>
          <div t0TooltipContent>
            <p>Click to read the documentation</p>
          </div>
        </ng-container>
      </div>

      <div t0Example title="Formatted Content">
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" class="w-fit">Status</button>
          <div t0TooltipContent>
            <div class="flex flex-col gap-1">
              <p class="font-semibold">Active</p>
              <p class="text-xs opacity-80">Last updated 2 hours ago</p>
            </div>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class TooltipExample {
  protected readonly sides = ['start', 'left', 'top', 'bottom', 'right', 'end'] as const;
}
