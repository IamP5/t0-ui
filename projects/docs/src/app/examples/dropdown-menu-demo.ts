import { Component, signal } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-demo',
  imports: [
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuLabel,
    MenuSeparator,
    MenuShortcut,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Menu (action)="last.set($event.value)">
      <button t0MenuTrigger variant="outline">Edit</button>
      <div t0MenuContent class="w-56">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuLabel>History</div>
            <div t0MenuItem value="undo" shortcut="mod+z">Undo <span t0MenuShortcut></span></div>
            <div t0MenuItem value="redo" shortcut="mod+shift+z">Redo <span t0MenuShortcut></span></div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuItem value="duplicate">Duplicate</div>
          <div t0MenuItem value="delete" destructive>Delete</div>
        </ng-container>
      </div>
    </ng-container>
    <p class="text-sm text-muted-foreground">Last action: {{ last() || 'none' }}</p>
  `,
})
export class DropdownMenuDemo {
  protected readonly last = signal('');
}
