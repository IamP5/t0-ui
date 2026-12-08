import { Component } from '@angular/core';
import { LucideInfo } from '@lucide/angular';
import { Bubble, BubbleContent, BubbleReactions } from '@/components/ui/bubble/bubble';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-bubble-popover-demo',
  imports: [
    Bubble,
    BubbleContent,
    BubbleReactions,
    LucideInfo,
    Popover,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
    PopupLazy,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4 py-12">
      <div t0Bubble align="end">
        <div t0BubbleContent>Run the build script.</div>
      </div>
      <div t0Bubble variant="destructive">
        <div t0BubbleContent>Failed to run the command.</div>
        <div t0BubbleReactions>
          <ng-container t0Popover>
            <button
              t0PopoverTrigger
              variant="ghost"
              size="icon-xs"
              aria-label="Show error details"
              class="aria-expanded:text-destructive"
            >
              <svg lucideInfo></svg>
            </button>
            <div t0PopoverContent>
              <ng-container *t0PopupLazy>
                <div t0PopoverHeader>
                  <h2 t0PopoverTitle class="text-sm">Command failed with exit code 1</h2>
                  <p t0PopoverDescription class="text-sm">ENOENT: no such file or directory, open pnpm-lock.yaml</p>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
})
export class BubblePopoverDemo {}
