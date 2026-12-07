import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuGroupLabel,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-demo',
  imports: [
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuGroupLabel,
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
      <div t0MenuContent class="w-40" align="start">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>My Account</div>
            <div t0MenuItem value="profile" shortcut="mod+shift+p">Profile <span t0MenuShortcut></span></div>
            <div t0MenuItem value="billing" shortcut="mod+b">Billing <span t0MenuShortcut></span></div>
            <div t0MenuItem value="settings" shortcut="mod+s">Settings <span t0MenuShortcut></span></div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem value="team">Team</div>
            <ng-container t0MenuSub>
              <div t0MenuSubTrigger>Invite users</div>
              <div t0MenuSubContent>
                <div t0MenuItem value="email">Email</div>
                <div t0MenuItem value="message">Message</div>
                <div t0MenuSeparator></div>
                <div t0MenuItem value="more">More...</div>
              </div>
            </ng-container>
            <div t0MenuItem value="new-team" shortcut="mod+t">New Team <span t0MenuShortcut></span></div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem value="github">GitHub</div>
            <div t0MenuItem value="support">Support</div>
            <div t0MenuItem value="api" disabled>API</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem value="log-out" shortcut="mod+shift+q">Log out <span t0MenuShortcut></span></div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuDemo {}
