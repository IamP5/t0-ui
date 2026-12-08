import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-submenu-demo',
  imports: [
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuSeparator,
    MenuShortcut,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Open</button>
      <div t0MenuContent>
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuItem value="team">Team</div>
            <ng-container t0MenuSub>
              <div t0MenuSubTrigger>Invite users</div>
              <div t0MenuSubContent>
                <div t0MenuItem value="email">Email</div>
                <div t0MenuItem value="message">Message</div>
                <ng-container t0MenuSub>
                  <div t0MenuSubTrigger>More options</div>
                  <div t0MenuSubContent>
                    <div t0MenuItem value="calendly">Calendly</div>
                    <div t0MenuItem value="slack">Slack</div>
                    <div t0MenuSeparator></div>
                    <div t0MenuItem value="webhook">Webhook</div>
                  </div>
                </ng-container>
                <div t0MenuSeparator></div>
                <div t0MenuItem value="advanced">Advanced...</div>
              </div>
            </ng-container>
            <div t0MenuItem value="new-team" shortcut="mod+t">New Team <span t0MenuShortcut></span></div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuSubmenuDemo {}
