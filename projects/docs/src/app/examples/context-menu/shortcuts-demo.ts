import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-shortcuts-demo',
  imports: [
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
    MenuContextTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0ContextMenu>
      <div
        t0MenuContextTrigger
        tabindex="0"
        aria-label="Page"
        class="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed text-sm"
      >
        <span class="hidden pointer-fine:inline-block">Right click here</span>
        <span class="hidden pointer-coarse:inline-block">Long press here</span>
      </div>
      <div t0ContextMenuContent>
        <ng-container *t0PopupLazy>
          <div t0ContextMenuGroup>
            <div t0ContextMenuItem value="back" shortcut="mod+[">Back <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="forward" shortcut="mod+]" disabled>Forward <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="reload" shortcut="mod+r">Reload <span t0ContextMenuShortcut></span></div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuItem value="save" shortcut="mod+s">Save <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="save-as" shortcut="mod+shift+s">Save As... <span t0ContextMenuShortcut></span></div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuShortcutsDemo {}
