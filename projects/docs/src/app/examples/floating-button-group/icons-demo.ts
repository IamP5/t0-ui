import { Component } from '@angular/core';
import { LucideCopy, LucideLink, LucideReply, LucideStar } from '@lucide/angular';
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
} from '@/components/ui/floating-button-group/floating-button-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-floating-button-group-icons-demo',
  imports: [
    FloatingButtonGroup,
    FloatingButtonGroupItem,
    FloatingButtonGroupSeparator,
    LucideCopy,
    LucideLink,
    LucideReply,
    LucideStar,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div t0FloatingButtonGroup [presenceEnter]="false" aria-label="Message">
      <ng-container t0Tooltip>
        <button t0FloatingButtonGroupItem t0TooltipTrigger size="icon-sm" aria-label="Reply"><svg lucideReply /></button>
        <div t0TooltipContent>Reply</div>
      </ng-container>
      <ng-container t0Tooltip>
        <button t0FloatingButtonGroupItem t0TooltipTrigger size="icon-sm" aria-label="Star"><svg lucideStar /></button>
        <div t0TooltipContent>Star</div>
      </ng-container>
      <div t0FloatingButtonGroupSeparator></div>
      <ng-container t0Tooltip>
        <button t0FloatingButtonGroupItem t0TooltipTrigger size="icon-sm" aria-label="Copy text"><svg lucideCopy /></button>
        <div t0TooltipContent>Copy text</div>
      </ng-container>
      <ng-container t0Tooltip>
        <button t0FloatingButtonGroupItem t0TooltipTrigger size="icon-sm" aria-label="Copy link"><svg lucideLink /></button>
        <div t0TooltipContent>Copy link</div>
      </ng-container>
    </div>
  `,
})
export class FloatingButtonGroupIconsDemo {}
