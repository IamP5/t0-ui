import { Component } from '@angular/core';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';

@Component({
  selector: 'docs-hover-card-sides-demo',
  imports: [HoverCard, HoverCardContent, HoverCardTrigger],
  template: `
    <div class="flex flex-wrap justify-center gap-2">
      @for (side of sides; track side) {
        <ng-container t0HoverCard [delay]="100" [closeDelay]="100">
          <a t0HoverCardTrigger variant="outline" class="capitalize" href="/docs/components/hover-card">{{ side }}</a>
          <div t0HoverCardContent [side]="side">
            <div class="flex flex-col gap-1">
              <h4 class="font-medium">Hover Card</h4>
              <p>This hover card appears on the {{ side }} side of the trigger.</p>
            </div>
          </div>
        </ng-container>
      }
    </div>
  `,
})
export class HoverCardSidesDemo {
  protected readonly sides = ['left', 'top', 'bottom', 'right'] as const;
}
