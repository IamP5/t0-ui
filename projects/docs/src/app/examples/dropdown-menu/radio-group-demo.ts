import { Component, signal } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-radio-group-demo',
  imports: [Menu, MenuContent, MenuGroupLabel, MenuRadioGroup, MenuRadioItem, MenuTrigger, PopupLazy],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Open</button>
      <div t0MenuContent class="w-32">
        <ng-container *t0PopupLazy>
          <div t0MenuRadioGroup [(value)]="position">
            <div t0MenuGroupLabel>Panel Position</div>
            <div t0MenuRadioItem value="top">Top</div>
            <div t0MenuRadioItem value="bottom">Bottom</div>
            <div t0MenuRadioItem value="right">Right</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuRadioGroupDemo {
  protected readonly position = signal('bottom');
}
