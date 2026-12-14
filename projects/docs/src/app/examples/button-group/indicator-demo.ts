import { Component } from '@angular/core';
import { LucideArchive, LucideClock, LucideEllipsis, LucideReply } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup, ButtonGroupIndicator } from '@/components/ui/button-group/button-group';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-button-group-indicator-demo',
  imports: [
    Button,
    ButtonGroup,
    ButtonGroupIndicator,
    LucideArchive,
    LucideClock,
    LucideEllipsis,
    LucideReply,
    Menu,
    MenuContent,
    MenuItem,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div t0ButtonGroup aria-label="Mail actions">
      <span t0ButtonGroupIndicator></span>
      <button t0Button variant="ghost"><svg lucideReply data-icon="inline-start" /> Reply</button>
      <button t0Button variant="ghost"><svg lucideArchive data-icon="inline-start" /> Archive</button>
      <button t0Button variant="ghost"><svg lucideClock data-icon="inline-start" /> Snooze</button>
      <ng-container t0Menu>
        <button t0MenuTrigger variant="ghost" size="icon" aria-label="More options"><svg lucideEllipsis /></button>
        <div t0MenuContent align="end" class="w-40">
          <ng-container *t0PopupLazy>
            <div t0MenuItem value="read">Mark as read</div>
            <div t0MenuItem value="label">Add a label</div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class ButtonGroupIndicatorDemo {}
