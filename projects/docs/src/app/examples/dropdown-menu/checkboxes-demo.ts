import { Component, signal } from '@angular/core';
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
  selector: 'docs-dropdown-menu-checkboxes-demo',
  imports: [Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuTrigger, PopupLazy],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Open</button>
      <div t0MenuContent class="w-40">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>Appearance</div>
            <div t0MenuCheckboxItem value="status-bar" [(checked)]="showStatusBar">Status Bar</div>
            <div t0MenuCheckboxItem value="activity-bar" [(checked)]="showActivityBar" disabled>Activity Bar</div>
            <div t0MenuCheckboxItem value="panel" [(checked)]="showPanel">Panel</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuCheckboxesDemo {
  protected readonly showStatusBar = signal(true);
  protected readonly showActivityBar = signal(false);
  protected readonly showPanel = signal(false);
}
