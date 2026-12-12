import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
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
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-tasks-user-nav',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuSeparator,
    MenuShortcut,
    MenuTrigger,
    PopupLazy,
  ],
  host: { class: 'contents' },
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="ghost" aria-label="Open user menu" class="relative h-8 w-8 rounded-full">
        <span t0Avatar class="h-9 w-9">
          <img t0AvatarImage src="/avatars/03.png" alt="@shadcn" />
          <span t0AvatarFallback>SC</span>
        </span>
      </button>
      <div t0MenuContent class="w-56" align="end">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel class="font-normal">
              <div class="flex flex-col space-y-1">
                <p class="text-sm leading-none font-medium">shadcn</p>
                <p class="text-xs leading-none text-muted-foreground">m&#64;example.com</p>
              </div>
            </div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem>
              Profile
              <span t0MenuShortcut>⇧⌘P</span>
            </div>
            <div t0MenuItem>
              Billing
              <span t0MenuShortcut>⌘B</span>
            </div>
            <div t0MenuItem>
              Settings
              <span t0MenuShortcut>⌘S</span>
            </div>
            <div t0MenuItem>New Team</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuItem>
            Log out
            <span t0MenuShortcut>⇧⌘Q</span>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class UserNav {}
