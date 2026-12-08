import { Component, signal } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

@Component({
  selector: 'docs-context-menu-radio-demo',
  imports: [
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuLabel,
    ContextMenuRadioGroup,
    ContextMenuRadioItem,
    ContextMenuSeparator,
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
            <div t0ContextMenuLabel>People</div>
            <div t0ContextMenuRadioGroup [(value)]="user">
              <div t0ContextMenuRadioItem value="pedro">Pedro Duarte</div>
              <div t0ContextMenuRadioItem value="colm">Colm Tuite</div>
            </div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuLabel>Theme</div>
            <div t0ContextMenuRadioGroup [(value)]="theme">
              <div t0ContextMenuRadioItem value="light">Light</div>
              <div t0ContextMenuRadioItem value="dark">Dark</div>
              <div t0ContextMenuRadioItem value="system">System</div>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuRadioDemo {
  protected readonly user = signal('pedro');
  protected readonly theme = signal('light');
}
