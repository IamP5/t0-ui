import { Component } from '@angular/core';
import { LucideCreditCard, LucideLogOut, LucideSettings, LucideUser } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-icons-demo',
  imports: [Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, PopupLazy, LucideCreditCard, LucideLogOut, LucideSettings, LucideUser],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Open</button>
      <div t0MenuContent>
        <ng-container *t0PopupLazy>
          <div t0MenuItem value="profile"><svg lucideUser /> Profile</div>
          <div t0MenuItem value="billing"><svg lucideCreditCard /> Billing</div>
          <div t0MenuItem value="settings"><svg lucideSettings /> Settings</div>
          <div t0MenuSeparator></div>
          <div t0MenuItem value="log-out" variant="destructive" data-agent-confirm="Signs you out of your account">
            <svg lucideLogOut /> Log out
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuIconsDemo {}
