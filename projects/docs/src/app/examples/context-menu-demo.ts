import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
  ContextMenuLabel,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-demo',
  imports: [
    ContextMenu,
    ContextMenuCheckboxItem,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuRadioGroup,
    ContextMenuRadioItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
    MenuContextTrigger,
    ContextMenuLabel,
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
      <div t0ContextMenuContent class="w-48">
        <ng-container *t0PopupLazy>
          <div t0ContextMenuGroup>
            <div t0ContextMenuItem value="back" shortcut="mod+[">Back <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="forward" shortcut="mod+]" disabled>Forward <span t0ContextMenuShortcut></span></div>
            <div t0ContextMenuItem value="reload" shortcut="mod+r">Reload <span t0ContextMenuShortcut></span></div>
            <ng-container t0ContextMenuSub>
              <div t0ContextMenuSubTrigger>More Tools</div>
              <div t0ContextMenuSubContent class="w-44">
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
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuCheckboxItem value="bookmarks" defaultChecked>Show Bookmarks</div>
            <div t0ContextMenuCheckboxItem value="urls">Show Full URLs</div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuRadioGroup defaultValue="pedro">
              <div t0ContextMenuLabel>People</div>
              <div t0ContextMenuRadioItem value="pedro">Pedro Duarte</div>
              <div t0ContextMenuRadioItem value="colm">Colm Tuite</div>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuDemo {}
