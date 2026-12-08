import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-shortcuts-demo',
  imports: [Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuShortcut, MenuTrigger, PopupLazy],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Open</button>
      <div t0MenuContent>
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>My Account</div>
            <div t0MenuItem value="profile" shortcut="mod+shift+p">Profile <span t0MenuShortcut></span></div>
            <div t0MenuItem value="billing" shortcut="mod+b">Billing <span t0MenuShortcut></span></div>
            <div t0MenuItem value="settings" shortcut="mod+s">Settings <span t0MenuShortcut></span></div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuItem value="log-out" shortcut="mod+shift+q">Log out <span t0MenuShortcut></span></div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuShortcutsDemo {}
