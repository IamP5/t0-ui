import { Component } from '@angular/core';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from '@/components/ui/menubar/menubar';

@Component({
  selector: 'docs-menubar-submenu-demo',
  imports: [
    Menubar,
    MenubarContent,
    MenubarItem,
    MenubarMenu,
    MenubarSeparator,
    MenubarShortcut,
    MenubarSub,
    MenubarSubContent,
    MenubarSubTrigger,
    MenubarTrigger,
  ],
  template: `
    <div t0Menubar class="w-72" aria-label="Editor">
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>File</button>
        <div t0MenubarContent>
          <ng-container t0MenubarSub>
            <div t0MenubarSubTrigger>Share</div>
            <div t0MenubarSubContent>
              <div t0MenubarItem value="email-link">Email link</div>
              <div t0MenubarItem value="messages">Messages</div>
              <div t0MenubarItem value="notes">Notes</div>
            </div>
          </ng-container>
          <div t0MenubarSeparator></div>
          <div t0MenubarItem value="print" shortcut="mod+p">Print... <span t0MenubarShortcut></span></div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Edit</button>
        <div t0MenubarContent>
          <div t0MenubarItem value="undo" shortcut="mod+z">Undo <span t0MenubarShortcut></span></div>
          <div t0MenubarItem value="redo" shortcut="mod+shift+z">Redo <span t0MenubarShortcut></span></div>
          <div t0MenubarSeparator></div>
          <ng-container t0MenubarSub>
            <div t0MenubarSubTrigger>Find</div>
            <div t0MenubarSubContent>
              <div t0MenubarItem value="find">Find...</div>
              <div t0MenubarItem value="find-next">Find Next</div>
              <div t0MenubarItem value="find-previous">Find Previous</div>
            </div>
          </ng-container>
          <div t0MenubarSeparator></div>
          <div t0MenubarItem value="cut">Cut</div>
          <div t0MenubarItem value="copy">Copy</div>
          <div t0MenubarItem value="paste">Paste</div>
        </div>
      </ng-container>
    </div>
  `,
})
export class MenubarSubmenuDemo {}
