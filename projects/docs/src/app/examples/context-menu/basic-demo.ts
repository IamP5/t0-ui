import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-basic-demo',
  imports: [ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, MenuContextTrigger, PopupLazy],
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
            <div t0ContextMenuItem value="back">Back</div>
            <div t0ContextMenuItem value="forward" disabled>Forward</div>
            <div t0ContextMenuItem value="reload">Reload</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuBasicDemo {}
