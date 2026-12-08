import { Component } from '@angular/core';
import { LucideBadgeCheck, LucideBell, LucideCreditCard, LucideLogOut } from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { PopupLazy } from '@/lib/popup';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-avatar-demo',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    LucideBadgeCheck,
    LucideBell,
    LucideCreditCard,
    LucideLogOut,
  ],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="ghost" size="icon" class="rounded-full border-0" aria-label="Open account menu">
        <span t0Avatar>
          <img t0AvatarImage src="https://github.com/shadcn.png" alt="shadcn" />
          <span t0AvatarFallback>LR</span>
        </span>
      </button>
      <div t0MenuContent align="end">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuItem value="account"><svg lucideBadgeCheck /> Account</div>
            <div t0MenuItem value="billing"><svg lucideCreditCard /> Billing</div>
            <div t0MenuItem value="notifications"><svg lucideBell /> Notifications</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuItem value="sign-out"><svg lucideLogOut /> Sign Out</div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuAvatarDemo {}
