import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuHighlight,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';

// A menu with the id of its highlight, and its twin without one, `plain-<id>`, whose rows have to look the same.
@Component({
  selector: 'app-root',
  imports: [
    ContextMenu,
    ContextMenuCheckboxItem,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuHighlight,
    ContextMenuItem,
    ContextMenuLabel,
    ContextMenuRadioGroup,
    ContextMenuRadioItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
    MenuContextTrigger,
    PopupLazy,
  ],
  template: `
    <div class="grid grid-cols-[400px_400px] items-start gap-10 p-10 text-start">
      @for (p of ['', 'plain-']; track p) {
        <ng-container t0ContextMenu>
          <div t0MenuContextTrigger tabindex="0" class="h-64 rounded-xl border" [attr.aria-label]="p + 'Page'" [id]="p + 'area'"></div>
          <div t0ContextMenuContent class="w-52" [class.max-h-32!]="short()" [id]="p + 'menu'">
            @if (!p) {
              <span t0ContextMenuHighlight id="fill"></span>
            }
            <div t0ContextMenuGroup>
              <div t0ContextMenuLabel>Edit</div>
              <div t0ContextMenuItem value="undo" [id]="p + 'undo'">Undo</div>
              <div t0ContextMenuItem value="redo" shortcut="mod+y" [id]="p + 'redo'">Redo <span t0ContextMenuShortcut></span></div>
              <div t0ContextMenuItem value="paste" disabled [id]="p + 'paste'">Paste</div>
            </div>
            <div t0ContextMenuSeparator></div>
            <div t0ContextMenuCheckboxItem value="wrap" defaultChecked [id]="p + 'wrap'">Word wrap</div>
            <div t0ContextMenuRadioGroup defaultValue="spaces">
              <div t0ContextMenuRadioItem value="spaces" [id]="p + 'spaces'">Spaces</div>
              <div t0ContextMenuRadioItem value="tabs" [id]="p + 'tabs'">Tabs</div>
            </div>
            <ng-container t0ContextMenuSub>
              <div t0ContextMenuSubTrigger [id]="p + 'find'">Find</div>
              <div t0ContextMenuSubContent [id]="p + 'sub'">
                @if (!p) {
                  <span t0ContextMenuHighlight id="sub-fill"></span>
                }
                <div t0ContextMenuItem value="file" [id]="p + 'file'">Find in this file</div>
                <div t0ContextMenuItem value="replace" [id]="p + 'replace'">Replace</div>
              </div>
            </ng-container>
            <div t0ContextMenuItem value="delete" variant="destructive" [id]="p + 'delete'">Delete line</div>
          </div>
        </ng-container>
      }
      <ng-container t0ContextMenu>
        <div t0MenuContextTrigger tabindex="0" class="h-24 rounded-xl border" aria-label="Brand" id="brand-area"></div>
        <div t0ContextMenuContent id="brand-menu" class="[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]">
          <span t0ContextMenuHighlight id="brand-fill"></span>
          <div t0ContextMenuItem value="one" shortcut="mod+u" id="brand-one">One <span t0ContextMenuShortcut></span></div>
          <div t0ContextMenuCheckboxItem value="two" id="brand-two" defaultChecked>Two</div>
          <ng-container t0ContextMenuSub>
            <div t0ContextMenuSubTrigger id="brand-sub">Three</div>
            <div t0ContextMenuSubContent><div t0ContextMenuItem value="four" id="brand-four">Four</div></div>
          </ng-container>
        </div>
      </ng-container>
      <ng-container t0ContextMenu>
        <div t0MenuContextTrigger tabindex="0" class="h-24 rounded-xl border" aria-label="Lazy" id="lazy-area"></div>
        <div t0ContextMenuContent id="lazy-menu">
          <ng-container *t0PopupLazy>
            <span t0ContextMenuHighlight id="lazy-fill"></span>
            <div t0ContextMenuItem value="ruler" id="ruler">Ruler</div>
            <div t0ContextMenuItem value="grid" id="grid">Grid</div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class App {
  readonly short = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
