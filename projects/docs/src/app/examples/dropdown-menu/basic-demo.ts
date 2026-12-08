import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-basic-demo',
  imports: [Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger, PopupLazy],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Open</button>
      <div t0MenuContent>
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>My Account</div>
            <div t0MenuItem value="profile">Profile</div>
            <div t0MenuItem value="billing">Billing</div>
            <div t0MenuItem value="settings">Settings</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuItem value="github">GitHub</div>
          <div t0MenuItem value="support">Support</div>
          <div t0MenuItem value="api" disabled>API</div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuBasicDemo {}
