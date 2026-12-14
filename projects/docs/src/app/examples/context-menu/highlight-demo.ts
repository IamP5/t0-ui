import { Component, signal } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuHighlight,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-highlight-demo',
  imports: [
    ContextMenu,
    ContextMenuCheckboxItem,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuHighlight,
    ContextMenuItem,
    ContextMenuLabel,
    ContextMenuSeparator,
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
        aria-label="Document"
        class="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed text-sm"
      >
        <span class="hidden pointer-fine:inline-block">Right click here</span>
        <span class="hidden pointer-coarse:inline-block">Long press here</span>
      </div>
      <div t0ContextMenuContent class="w-48">
        <ng-container *t0PopupLazy>
          <span t0ContextMenuHighlight></span>
          <div t0ContextMenuGroup>
            <div t0ContextMenuItem value="rename">Rename</div>
            <div t0ContextMenuItem value="duplicate">Duplicate</div>
            <ng-container t0ContextMenuSub>
              <div t0ContextMenuSubTrigger>Move to</div>
              <div t0ContextMenuSubContent>
                <span t0ContextMenuHighlight></span>
                <div t0ContextMenuItem value="drafts">Drafts</div>
                <div t0ContextMenuItem value="shared">Shared</div>
                <div t0ContextMenuItem value="templates">Templates</div>
              </div>
            </ng-container>
            <div t0ContextMenuItem value="archive">Archive</div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuLabel>Show</div>
            <div t0ContextMenuCheckboxItem value="outline" [(checked)]="outline">Outline</div>
            <div t0ContextMenuCheckboxItem value="comments" [(checked)]="comments">Comments</div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the document">Delete</div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuHighlightDemo {
  protected readonly outline = signal(true);
  protected readonly comments = signal(false);
}
