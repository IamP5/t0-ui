import { Component } from '@angular/core';
import { LucideClipboardPaste, LucideCopy, LucideScissors, LucideTrash } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-icons-demo',
  imports: [
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuSeparator,
    MenuContextTrigger,
    PopupLazy,
    LucideClipboardPaste,
    LucideCopy,
    LucideScissors,
    LucideTrash,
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
            <div t0ContextMenuItem value="copy"><svg lucideCopy /> Copy</div>
            <div t0ContextMenuItem value="cut"><svg lucideScissors /> Cut</div>
            <div t0ContextMenuItem value="paste"><svg lucideClipboardPaste /> Paste</div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the selection">
              <svg lucideTrash /> Delete
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuIconsDemo {}
