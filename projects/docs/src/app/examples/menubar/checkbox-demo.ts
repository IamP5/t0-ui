import { Component } from '@angular/core';
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from '@/components/ui/menubar/menubar';

@Component({
  selector: 'docs-menubar-checkbox-demo',
  imports: [
    Menubar,
    MenubarCheckboxItem,
    MenubarContent,
    MenubarItem,
    MenubarMenu,
    MenubarSeparator,
    MenubarShortcut,
    MenubarTrigger,
  ],
  template: `
    <div t0Menubar class="w-72" aria-label="Browser">
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>View</button>
        <div t0MenubarContent class="w-64">
          <div t0MenubarCheckboxItem value="bookmarks-bar">Always Show Bookmarks Bar</div>
          <div t0MenubarCheckboxItem value="full-urls" defaultChecked>Always Show Full URLs</div>
          <div t0MenubarSeparator></div>
          <div t0MenubarItem value="reload" shortcut="mod+r" inset>Reload <span t0MenubarShortcut></span></div>
          <div t0MenubarItem value="force-reload" shortcut="mod+shift+r" disabled inset>
            Force Reload <span t0MenubarShortcut></span>
          </div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Format</button>
        <div t0MenubarContent>
          <div t0MenubarCheckboxItem value="strikethrough" defaultChecked>Strikethrough</div>
          <div t0MenubarCheckboxItem value="code">Code</div>
          <div t0MenubarCheckboxItem value="superscript">Superscript</div>
        </div>
      </ng-container>
    </div>
  `,
})
export class MenubarCheckboxDemo {}
