import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-submenu-demo',
  imports: [
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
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
            <div t0ContextMenuItem value="copy" shortcut="mod+c">Copy <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="cut" shortcut="mod+x">Cut <span t0ContextMenuShortcut></span></div>
          </div>
          <ng-container t0ContextMenuSub>
            <div t0ContextMenuSubTrigger>More Tools</div>
            <div t0ContextMenuSubContent>
              <div t0ContextMenuGroup>
                <div t0ContextMenuItem value="save">Save Page...</div>
                <div t0ContextMenuItem value="shortcut">Create Shortcut...</div>
                <div t0ContextMenuItem value="name">Name Window...</div>
              </div>
              <div t0ContextMenuSeparator></div>
              <div t0ContextMenuGroup>
                <div t0ContextMenuItem value="developer">Developer Tools</div>
              </div>
              <div t0ContextMenuSeparator></div>
              <div t0ContextMenuGroup>
                <div t0ContextMenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the page">Delete</div>
              </div>
            </div>
          </ng-container>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuSubmenuDemo {}
