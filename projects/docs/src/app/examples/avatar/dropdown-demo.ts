import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { PopupLazy } from '@/lib/popup';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-avatar-dropdown-demo',
  imports: [Avatar, AvatarFallback, AvatarImage, Menu, MenuContent, MenuGroup, MenuItem, MenuSeparator, MenuTrigger, PopupLazy],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="ghost" size="icon" class="rounded-full border-0" aria-label="Open account menu">
        <span t0Avatar>
          <img t0AvatarImage src="https://github.com/shadcn.png" alt="shadcn" />
          <span t0AvatarFallback>CN</span>
        </span>
      </button>
      <div t0MenuContent class="w-32">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuItem value="profile">Profile</div>
            <div t0MenuItem value="billing">Billing</div>
            <div t0MenuItem value="settings">Settings</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem value="log-out" variant="destructive" data-agent-confirm="Signs you out of your account">Log out</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class AvatarDropdownDemo {}
