import { Component } from '@angular/core';
import { LucideArrowLeft, LucideArrowRight } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-kbd-lab',
  imports: [
    Button,
    Kbd,
    KbdGroup,
    LucideArrowLeft,
    LucideArrowRight,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div class="flex flex-col items-start gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <kbd t0Kbd>K</kbd>
        <kbd t0Kbd>Esc</kbd>
        <kbd t0Kbd>Enter</kbd>
        <kbd t0Kbd>⌘</kbd>
        <kbd t0Kbd><svg lucideArrowLeft aria-label="Left arrow" /></kbd>
        <kbd t0Kbd><svg lucideArrowRight aria-hidden="true" /> Next</kbd>
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <kbd t0KbdGroup>
          <kbd t0Kbd>⌘</kbd>
          <kbd t0Kbd>K</kbd>
        </kbd>
        <kbd t0KbdGroup>
          <kbd t0Kbd>Ctrl</kbd>
          <span>+</span>
          <kbd t0Kbd>Shift</kbd>
          <span>+</span>
          <kbd t0Kbd>P</kbd>
        </kbd>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <span class="text-muted-foreground">pressed</span>
        <kbd t0Kbd pressed>K</kbd>
        <kbd t0KbdGroup>
          <kbd t0Kbd pressed>Ctrl</kbd>
          <kbd t0Kbd>B</kbd>
        </kbd>
        <kbd t0Kbd pressed><svg lucideArrowLeft aria-label="Left arrow, held" /></kbd>
        <span class="inline-flex gap-1 rounded-md bg-foreground p-2" data-slot="tooltip-content">
          <kbd t0Kbd pressed>S</kbd>
          <kbd t0Kbd>P</kbd>
        </span>
      </div>
      <p class="text-sm text-muted-foreground">
        Press
        <kbd t0KbdGroup><kbd t0Kbd>⌘</kbd><kbd t0Kbd>J</kbd></kbd>
        to open the panel.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <button t0Button variant="outline" size="sm" type="button">Accept <kbd t0Kbd>⏎</kbd></button>
        <button t0Button variant="outline" size="sm" type="button">Cancel <kbd t0Kbd>Esc</kbd></button>
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" size="sm" type="button">Save</button>
          <div t0TooltipContent>Save changes <kbd t0Kbd>S</kbd></div>
        </ng-container>
        <ng-container t0Tooltip>
          <button t0Button t0TooltipTrigger variant="outline" size="sm" type="button">Print</button>
          <div t0TooltipContent>
            Print the page
            <kbd t0KbdGroup><kbd t0Kbd>Ctrl</kbd><kbd t0Kbd>P</kbd></kbd>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class KbdLab {}
