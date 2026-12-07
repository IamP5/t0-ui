import { Component } from '@angular/core';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-hover-card-demo',
  imports: [HoverCard, HoverCardContent, HoverCardTrigger, PopupLazy],
  template: `
    <ng-container t0HoverCard [delay]="10" [closeDelay]="100">
      <a t0HoverCardTrigger variant="link" href="https://nextjs.org" target="_blank" rel="noreferrer">Hover Here</a>
      <div t0HoverCardContent class="flex w-64 flex-col gap-0.5">
        <ng-container *t0PopupLazy>
          <div class="font-semibold">&#64;nextjs</div>
          <div>The React Framework – created and maintained by &#64;vercel.</div>
          <div class="mt-1 text-xs text-muted-foreground">Joined December 2021</div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class HoverCardDemo {}
