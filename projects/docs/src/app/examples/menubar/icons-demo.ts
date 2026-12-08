import { Component } from '@angular/core';
import {
  LucideCircleQuestionMark,
  LucideFile,
  LucideFolder,
  LucideSave,
  LucideSettings,
  LucideTrash,
} from '@lucide/angular';
import {
  Menubar,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from '@/components/ui/menubar/menubar';

@Component({
  selector: 'docs-menubar-icons-demo',
  imports: [
    Menubar,
    MenubarContent,
    MenubarGroup,
    MenubarItem,
    MenubarMenu,
    MenubarSeparator,
    MenubarShortcut,
    MenubarTrigger,
    LucideCircleQuestionMark,
    LucideFile,
    LucideFolder,
    LucideSave,
    LucideSettings,
    LucideTrash,
  ],
  template: `
    <div t0Menubar class="w-72" aria-label="Project">
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>File</button>
        <div t0MenubarContent>
          <div t0MenubarItem value="new-file" shortcut="mod+n"><svg lucideFile /> New File <span t0MenubarShortcut></span></div>
          <div t0MenubarItem value="open-folder"><svg lucideFolder /> Open Folder</div>
          <div t0MenubarSeparator></div>
          <div t0MenubarItem value="save" shortcut="mod+s"><svg lucideSave /> Save <span t0MenubarShortcut></span></div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>More</button>
        <div t0MenubarContent>
          <div t0MenubarGroup>
            <div t0MenubarItem value="settings"><svg lucideSettings /> Settings</div>
            <div t0MenubarItem value="help"><svg lucideCircleQuestionMark /> Help</div>
            <div t0MenubarSeparator></div>
            <div t0MenubarItem value="delete" variant="destructive" data-agent-confirm="Deletes the project">
              <svg lucideTrash /> Delete
            </div>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class MenubarIconsDemo {}
