import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuHighlight,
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
  selector: 'docs-context-menu-lab',
  imports: [
    ContextMenu,
    ContextMenuCheckboxItem,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuHighlight,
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
    <div class="flex flex-col gap-4">
      <div class="grid gap-2 sm:grid-cols-2">
        <ng-container t0ContextMenu (action)="last = $event.value">
          <div t0MenuContextTrigger tabindex="0" aria-label="Editor" [class]="area">Editor</div>
          <div t0ContextMenuContent class="w-56">
            <div t0ContextMenuGroup>
              <div t0ContextMenuLabel>History</div>
              <div t0ContextMenuItem value="undo" shortcut="mod+z">Undo <span t0ContextMenuShortcut></span></div>
              <div t0ContextMenuItem value="redo" shortcut="mod+shift+z">Redo <span t0ContextMenuShortcut></span></div>
            </div>
            <div t0ContextMenuSeparator></div>
            <div t0ContextMenuCheckboxItem value="wrap" defaultChecked>Word wrap</div>
            <div t0ContextMenuCheckboxItem value="minimap">Minimap</div>
            <div t0ContextMenuSeparator></div>
            <div t0ContextMenuRadioGroup defaultValue="spaces">
              <div t0ContextMenuLabel>Indent</div>
              <div t0ContextMenuRadioItem value="spaces">Spaces</div>
              <div t0ContextMenuRadioItem value="tabs">Tabs</div>
            </div>
            <div t0ContextMenuSeparator></div>
            <ng-container t0ContextMenuSub>
              <div t0ContextMenuSubTrigger>Find</div>
              <div t0ContextMenuSubContent>
                <div t0ContextMenuItem value="find">Find in file</div>
                <div t0ContextMenuItem value="replace">Replace</div>
              </div>
            </ng-container>
            <div t0ContextMenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the current line">Delete line</div>
          </div>
        </ng-container>
        <ng-container t0ContextMenu (action)="last = $event.value">
          <div t0MenuContextTrigger tabindex="0" aria-label="Viewport" [class]="area">Viewport, with inset rows</div>
          <div t0ContextMenuContent class="w-52">
            <div t0ContextMenuGroup>
              <div t0ContextMenuLabel inset>View</div>
              <div t0ContextMenuCheckboxItem value="sidebar" inset defaultChecked>Sidebar</div>
              <div t0ContextMenuItem value="zoom-in" inset>Zoom in</div>
              <div t0ContextMenuItem value="zoom-out" inset disabled>Zoom out</div>
            </div>
            <div t0ContextMenuSeparator></div>
            <div t0ContextMenuRadioGroup defaultValue="comfortable">
              <div t0ContextMenuLabel inset>Density</div>
              <div t0ContextMenuRadioItem value="comfortable" inset>Comfortable</div>
              <div t0ContextMenuRadioItem value="compact" inset>Compact</div>
            </div>
            <div t0ContextMenuSeparator></div>
            <ng-container t0ContextMenuSub>
              <div t0ContextMenuSubTrigger inset>More tools</div>
              <div t0ContextMenuSubContent>
                <div t0ContextMenuItem value="inspect">Inspect</div>
                <div t0ContextMenuItem value="reset" variant="destructive">Reset view</div>
              </div>
            </ng-container>
            <div t0ContextMenuItem value="close" variant="destructive" inset>Close window</div>
          </div>
        </ng-container>
        <ng-container t0ContextMenu (action)="last = $event.value">
          <div t0MenuContextTrigger tabindex="0" aria-label="Gallery" [class]="area">Gallery, with lazy items</div>
          <div t0ContextMenuContent>
            <ng-container *t0PopupLazy>
              @for (item of items; track item) {
                <div t0ContextMenuItem [value]="item" [attr.data-agent-confirm]="item === 'Remove' ? 'Removes the picture' : null">{{ item }}</div>
              }
            </ng-container>
          </div>
        </ng-container>
        <ng-container t0ContextMenu>
          <div t0MenuContextTrigger disabled aria-label="Locked" [class]="area">Locked, shows the browser menu</div>
          <div t0ContextMenuContent>
            <div t0ContextMenuItem value="unlock">Unlock</div>
          </div>
        </ng-container>
        @for (look of looks; track look) {
          <ng-container t0ContextMenu (action)="last = $event.value">
            <div t0MenuContextTrigger tabindex="0" [attr.aria-label]="look" [class]="area">{{ look }}</div>
            <div t0ContextMenuContent class="w-52" [class]="look === 'Highlight' ? '' : '[--accent:var(--primary)] [--accent-foreground:var(--primary-foreground)]'">
              <span t0ContextMenuHighlight></span>
              <div t0ContextMenuItem value="cut" shortcut="mod+x">Cut <span t0ContextMenuShortcut></span></div>
              <div t0ContextMenuItem value="paste" disabled>Paste</div>
              <div t0ContextMenuSeparator></div>
              <div t0ContextMenuCheckboxItem value="ruler" defaultChecked>Ruler</div>
              <div t0ContextMenuRadioGroup defaultValue="page">
                <div t0ContextMenuLabel>Zoom</div>
                <div t0ContextMenuRadioItem value="page">Whole page</div>
                <div t0ContextMenuRadioItem value="width">Page width</div>
              </div>
              <div t0ContextMenuSeparator></div>
              <ng-container t0ContextMenuSub>
                <div t0ContextMenuSubTrigger>{{ look === 'Highlight' ? 'Export' : 'Share' }}</div>
                <div t0ContextMenuSubContent>
                  <span t0ContextMenuHighlight></span>
                  <div t0ContextMenuItem value="pdf">PDF</div>
                  <div t0ContextMenuItem value="text">Plain text</div>
                </div>
              </ng-container>
              <div t0ContextMenuItem value="remove" variant="destructive" data-agent-confirm="Removes the page">Remove page</div>
            </div>
          </ng-container>
        }
      </div>
      <output class="text-sm text-muted-foreground">Last action: {{ last }}</output>
    </div>
  `,
})
export class ContextMenuLab {
  protected readonly area =
    'flex h-24 items-center justify-center rounded-xl border border-dashed px-3 text-center text-sm data-disabled:opacity-50';
  protected readonly looks = ['Highlight', 'Another color'];
  protected readonly items = ['Open', 'Duplicate', 'Archive', 'Move', 'Share', 'Remove'];
  protected last = '';
}
