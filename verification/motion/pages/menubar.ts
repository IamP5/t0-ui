import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarContentHighlight,
  MenubarGroup,
  MenubarHighlight,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from '@/components/ui/menubar/menubar';

// A bar with its two highlights, and its twin without one, `plain-<id>`, whose triggers and rows have to look the same.
// The triggers are whole pixels wide: a browser rounds the background of a button to a pixel, and draws the edge of
// an element that a transform has moved by a part of one a little fainter.
@Component({
  selector: 'app-root',
  imports: [
    Menubar,
    MenubarCheckboxItem,
    MenubarContent,
    MenubarContentHighlight,
    MenubarGroup,
    MenubarHighlight,
    MenubarItem,
    MenubarLabel,
    MenubarMenu,
    MenubarRadioGroup,
    MenubarRadioItem,
    MenubarSeparator,
    MenubarShortcut,
    MenubarSub,
    MenubarSubContent,
    MenubarSubTrigger,
    MenubarTrigger,
  ],
  template: `
    <div class="flex flex-col items-start gap-80 p-10 text-start">
      @for (p of ['', 'plain-']; track p) {
        <div t0Menubar [id]="p + 'bar'" [attr.aria-label]="p + 'Editor'">
          @if (!p && shown()) {
            <span t0MenubarHighlight id="fill"></span>
          }
          <ng-container t0MenubarMenu>
            <button t0MenubarTrigger class="w-12" [id]="p + 'file'">File</button>
            <div t0MenubarContent class="w-52" [id]="p + 'file-menu'">
              @if (!p) {
                <span t0MenubarContentHighlight id="file-fill"></span>
              }
              <div t0MenubarGroup>
                <div t0MenubarLabel>Edit</div>
                <div t0MenubarItem value="undo" shortcut="mod+z" [id]="p + 'undo'">Undo <span t0MenubarShortcut></span></div>
                <div t0MenubarItem value="redo" [id]="p + 'redo'">Redo</div>
                <div t0MenubarItem value="paste" disabled [id]="p + 'paste'">Paste</div>
              </div>
              <div t0MenubarSeparator></div>
              <div t0MenubarCheckboxItem value="wrap" defaultChecked [id]="p + 'wrap'">Word wrap</div>
              <div t0MenubarRadioGroup defaultValue="spaces">
                <div t0MenubarRadioItem value="spaces" [id]="p + 'spaces'">Spaces</div>
                <div t0MenubarRadioItem value="tabs" [id]="p + 'tabs'">Tabs</div>
              </div>
              <ng-container t0MenubarSub>
                <div t0MenubarSubTrigger [id]="p + 'find'">Find</div>
                <div t0MenubarSubContent [id]="p + 'sub'">
                  @if (!p) {
                    <span t0MenubarContentHighlight id="sub-fill"></span>
                  }
                  <div t0MenubarItem value="file" [id]="p + 'in-file'">Find in this file</div>
                  <div t0MenubarItem value="replace" [id]="p + 'replace'">Replace</div>
                </div>
              </ng-container>
              <div t0MenubarItem value="delete" variant="destructive" [id]="p + 'delete'">Delete line</div>
            </div>
          </ng-container>
          <ng-container t0MenubarMenu>
            <button t0MenubarTrigger class="w-20" [id]="p + 'selection'">Selection</button>
            <div t0MenubarContent [id]="p + 'selection-menu'">
              <div t0MenubarItem value="all" shortcut="mod+a" [id]="p + 'all'">Select all <span t0MenubarShortcut></span></div>
            </div>
          </ng-container>
          <ng-container t0MenubarMenu>
            <button t0MenubarTrigger class="w-14" [id]="p + 'view'">View</button>
            <div t0MenubarContent [id]="p + 'view-menu'">
              <div t0MenubarItem value="zoom" [id]="p + 'zoom'">Zoom in</div>
            </div>
          </ng-container>
          <ng-container t0MenubarMenu>
            <button t0MenubarTrigger disabled class="w-16" [id]="p + 'plugins'">Plugins</button>
            <div t0MenubarContent><div t0MenubarItem value="browse">Browse</div></div>
          </ng-container>
        </div>
      }
    </div>
  `,
})
export class App {
  readonly shown = signal(true);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
