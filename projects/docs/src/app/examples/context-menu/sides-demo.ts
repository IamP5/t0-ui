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
  selector: 'docs-context-menu-sides-demo',
  imports: [ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, MenuContextTrigger, PopupLazy],
  template: `
    <div class="grid w-full max-w-sm grid-cols-2 gap-4">
      @for (side of sides; track side) {
        <ng-container t0ContextMenu>
          <div
            t0MenuContextTrigger
            tabindex="0"
            [attr.aria-label]="'Page (' + side + ')'"
            class="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed text-sm"
          >
            <span class="hidden pointer-fine:inline-block">Right click ({{ side }})</span>
            <span class="hidden pointer-coarse:inline-block">Long press ({{ side }})</span>
          </div>
          <div t0ContextMenuContent [side]="side">
            <ng-container *t0PopupLazy>
              <div t0ContextMenuGroup>
                <div t0ContextMenuItem value="back">Back</div>
                <div t0ContextMenuItem value="forward">Forward</div>
                <div t0ContextMenuItem value="reload">Reload</div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      }
    </div>
  `,
})
export class ContextMenuSidesDemo {
  protected readonly sides = ['top', 'right', 'bottom', 'left'] as const;
}
