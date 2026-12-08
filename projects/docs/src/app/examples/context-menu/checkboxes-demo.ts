import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-checkboxes-demo',
  imports: [ContextMenu, ContextMenuCheckboxItem, ContextMenuContent, ContextMenuGroup, MenuContextTrigger, PopupLazy],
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
            <div t0ContextMenuCheckboxItem value="bookmarks-bar" defaultChecked>Show Bookmarks Bar</div>
            <div t0ContextMenuCheckboxItem value="full-urls">Show Full URLs</div>
            <div t0ContextMenuCheckboxItem value="developer-tools" defaultChecked>Show Developer Tools</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuCheckboxesDemo {}
