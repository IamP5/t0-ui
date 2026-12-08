import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-groups-demo',
  imports: [
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuLabel,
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
            <div t0ContextMenuLabel>File</div>
            <div t0ContextMenuItem value="new-file" shortcut="mod+n">New File <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="open-file" shortcut="mod+o">Open File <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="save" shortcut="mod+s">Save <span t0ContextMenuShortcut></span></div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuLabel>Edit</div>
            <div t0ContextMenuItem value="undo" shortcut="mod+z">Undo <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="redo" shortcut="mod+shift+z">Redo <span t0ContextMenuShortcut></span></div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuItem value="cut" shortcut="mod+x">Cut <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="copy" shortcut="mod+c">Copy <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="paste" shortcut="mod+v">Paste <span t0ContextMenuShortcut></span></div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuItem value="delete" shortcut="backspace" variant="destructive" data-agent-confirm="Deletes the selection">
              Delete <span t0ContextMenuShortcut></span>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuGroupsDemo {}
