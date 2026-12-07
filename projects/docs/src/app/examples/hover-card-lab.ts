import { Component } from '@angular/core';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';

@Component({
  selector: 'docs-hover-card-lab',
  imports: [HoverCard, HoverCardContent, HoverCardTrigger],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2">
        @for (side of sides; track side) {
          <ng-container t0HoverCard>
            <a t0HoverCardTrigger variant="outline" class="capitalize" href="https://nextjs.org" target="_blank" rel="noreferrer">{{ side }}</a>
            <div t0HoverCardContent [side]="side">Opens on the {{ side }} of its link.</div>
          </ng-container>
        }
      </div>
      <div class="flex flex-wrap gap-2">
        @for (align of aligns; track align) {
          <ng-container t0HoverCard>
            <a t0HoverCardTrigger variant="outline" class="capitalize" href="https://nextjs.org" target="_blank" rel="noreferrer">{{ align }}</a>
            <div t0HoverCardContent [align]="align" class="w-40">Lines up with the {{ align }} of its link.</div>
          </ng-container>
        }
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <ng-container t0HoverCard>
          <a t0HoverCardTrigger class="underline underline-offset-4" href="https://nextjs.org" target="_blank" rel="noreferrer">Unstyled</a>
          <div t0HoverCardContent>A trigger with no variant keeps the look of the link it is on.</div>
        </ng-container>
        <ng-container t0HoverCard [delay]="0" [closeDelay]="0">
          <a t0HoverCardTrigger variant="link" href="https://nextjs.org" target="_blank" rel="noreferrer">Instant</a>
          <div t0HoverCardContent>Opens and closes with no delay.</div>
        </ng-container>
        <ng-container t0HoverCard disabled>
          <a t0HoverCardTrigger variant="link" href="https://nextjs.org" target="_blank" rel="noreferrer">Disabled</a>
          <div t0HoverCardContent>A disabled card never opens.</div>
        </ng-container>
        <ng-container t0HoverCard>
          <a t0HoverCardTrigger variant="link" href="https://nextjs.org" target="_blank" rel="noreferrer">Offset</a>
          <div t0HoverCardContent align="start" [sideOffset]="12" [alignOffset]="4">Sits 12 pixels from its link, shifted by 4.</div>
        </ng-container>
      </div>
    </div>
  `,
})
export class HoverCardLab {
  protected readonly sides = ['top', 'right', 'bottom', 'left'] as const;
  protected readonly aligns = ['start', 'center', 'end'] as const;
}
