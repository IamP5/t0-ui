import { Component, signal } from '@angular/core';
import { LucideBell, LucideMail, LucideMessageSquare } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-checkboxes-icons-demo',
  imports: [
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuTrigger,
    PopupLazy,
    LucideBell,
    LucideMail,
    LucideMessageSquare,
  ],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Notifications</button>
      <div t0MenuContent class="w-48">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>Notification Preferences</div>
            <div t0MenuCheckboxItem value="email" [(checked)]="email"><svg lucideMail /> Email notifications</div>
            <div t0MenuCheckboxItem value="sms" [(checked)]="sms"><svg lucideMessageSquare /> SMS notifications</div>
            <div t0MenuCheckboxItem value="push" [(checked)]="push"><svg lucideBell /> Push notifications</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuCheckboxesIconsDemo {
  protected readonly email = signal(true);
  protected readonly sms = signal(false);
  protected readonly push = signal(true);
}
