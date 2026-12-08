import { Component } from '@angular/core';
import {
  LucideCheck,
  LucideChevronDown,
  LucideCopy,
  LucideShare,
  LucideTrash,
  LucideTriangleAlert,
  LucideUserRoundX,
  LucideVolumeOff,
} from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';

// Upstream's chevron trigger has no name. "More options" names it here, for a screen reader and an agent.
@Component({
  selector: 'docs-button-group-dropdown-demo',
  imports: [
    Button,
    ButtonGroup,
    LucideCheck,
    LucideChevronDown,
    LucideCopy,
    LucideShare,
    LucideTrash,
    LucideTriangleAlert,
    LucideUserRoundX,
    LucideVolumeOff,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div t0ButtonGroup>
      <button t0Button variant="outline">Follow</button>
      <ng-container t0Menu>
        <button t0MenuTrigger variant="outline" class="pl-2!" aria-label="More options"><svg lucideChevronDown /></button>
        <div t0MenuContent align="end" class="w-44">
          <ng-container *t0PopupLazy>
            <div t0MenuGroup>
              <div t0MenuItem value="mute"><svg lucideVolumeOff /> Mute Conversation</div>
              <div t0MenuItem value="read"><svg lucideCheck /> Mark as Read</div>
              <div t0MenuItem value="report"><svg lucideTriangleAlert /> Report Conversation</div>
              <div t0MenuItem value="block"><svg lucideUserRoundX /> Block User</div>
              <div t0MenuItem value="share"><svg lucideShare /> Share Conversation</div>
              <div t0MenuItem value="copy"><svg lucideCopy /> Copy Conversation</div>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuGroup>
              <div t0MenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the conversation">
                <svg lucideTrash /> Delete Conversation
              </div>
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class ButtonGroupDropdownDemo {}
