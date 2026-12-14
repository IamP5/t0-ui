import { Component, signal } from '@angular/core';
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarContentHighlight,
  MenubarHighlight,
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
  selector: 'docs-menubar-highlight-demo',
  imports: [
    Menubar,
    MenubarCheckboxItem,
    MenubarContent,
    MenubarContentHighlight,
    MenubarHighlight,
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
    <div t0Menubar class="w-72" aria-label="Notes">
      <span t0MenubarHighlight></span>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Note</button>
        <div t0MenubarContent>
          <span t0MenubarContentHighlight></span>
          <div t0MenubarItem value="new" shortcut="mod+n">New note <span t0MenubarShortcut></span></div>
          <div t0MenubarItem value="duplicate" shortcut="mod+d">Duplicate <span t0MenubarShortcut></span></div>
          <div t0MenubarSeparator></div>
          <ng-container t0MenubarSub>
            <div t0MenubarSubTrigger>Export</div>
            <div t0MenubarSubContent>
              <span t0MenubarContentHighlight></span>
              <div t0MenubarItem value="pdf">PDF</div>
              <div t0MenubarItem value="markdown">Markdown</div>
              <div t0MenubarItem value="text">Plain text</div>
            </div>
          </ng-container>
          <div t0MenubarSeparator></div>
          <div t0MenubarItem value="delete" variant="destructive" data-agent-confirm="Deletes the note">Delete</div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Text</button>
        <div t0MenubarContent>
          <span t0MenubarContentHighlight></span>
          <div t0MenubarItem value="bold" shortcut="mod+b">Bold <span t0MenubarShortcut></span></div>
          <div t0MenubarItem value="italic" shortcut="mod+i">Italic <span t0MenubarShortcut></span></div>
          <div t0MenubarItem value="underline" shortcut="mod+u">Underline <span t0MenubarShortcut></span></div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Window</button>
        <div t0MenubarContent>
          <span t0MenubarContentHighlight></span>
          <div t0MenubarCheckboxItem value="sidebar" [(checked)]="sidebar">Sidebar</div>
          <div t0MenubarCheckboxItem value="toolbar" [(checked)]="toolbar">Toolbar</div>
          <div t0MenubarSeparator></div>
          <div t0MenubarItem value="minimize" shortcut="mod+m">Minimize <span t0MenubarShortcut></span></div>
        </div>
      </ng-container>
    </div>
  `,
})
export class MenubarHighlightDemo {
  protected readonly sidebar = signal(true);
  protected readonly toolbar = signal(false);
}
