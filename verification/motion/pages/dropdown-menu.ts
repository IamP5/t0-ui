import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuHighlight,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

// A menu with the id of its highlight, and its twin without one, `plain-<id>`, whose rows have to look the same.
@Component({
  selector: 'app-root',
  imports: [
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuHighlight,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuShortcut,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div class="grid grid-cols-[400px_400px] items-start gap-10 p-10 text-start">
      @for (p of ['', 'plain-']; track p) {
        <ng-container t0Menu>
          <button t0MenuTrigger variant="outline" class="w-fit" [id]="p + 'trigger'">{{ p }}Menu</button>
          <div t0MenuContent class="w-52" [class.max-h-32!]="short()" [id]="p + 'menu'">
            @if (!p) {
              <span t0MenuHighlight id="fill"></span>
            }
            <div t0MenuGroup>
              <div t0MenuGroupLabel>Edit</div>
              <div t0MenuItem value="undo" [id]="p + 'undo'">Undo</div>
              <div t0MenuItem value="redo" [id]="p + 'redo'">Redo</div>
              <div t0MenuItem value="paste" disabled [id]="p + 'paste'">Paste</div>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuCheckboxItem value="wrap" [id]="p + 'wrap'">Word wrap</div>
            <div t0MenuRadioGroup defaultValue="spaces">
              <div t0MenuRadioItem value="spaces" [id]="p + 'spaces'">Spaces</div>
              <div t0MenuRadioItem value="tabs" [id]="p + 'tabs'">Tabs</div>
            </div>
            <ng-container t0MenuSub>
              <div t0MenuSubTrigger [id]="p + 'find'">Find</div>
              <div t0MenuSubContent [id]="p + 'sub'">
                @if (!p) {
                  <span t0MenuHighlight id="sub-fill"></span>
                }
                <div t0MenuItem value="file" [id]="p + 'file'">Find in this file</div>
                <div t0MenuItem value="replace" [id]="p + 'replace'">Replace</div>
              </div>
            </ng-container>
            <div t0MenuItem value="delete" variant="destructive" [id]="p + 'delete'">Delete line</div>
          </div>
        </ng-container>
      }
      <ng-container t0Menu>
        <button t0MenuTrigger variant="outline" class="w-fit" id="brand-trigger">Brand</button>
        <div t0MenuContent id="brand-menu" class="[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]">
          <span t0MenuHighlight id="brand-fill"></span>
          <div t0MenuItem value="one" id="brand-one">One <span t0MenuShortcut></span></div>
          <div t0MenuCheckboxItem value="two" id="brand-two" defaultChecked>Two</div>
          <ng-container t0MenuSub>
            <div t0MenuSubTrigger id="brand-sub">Three</div>
            <div t0MenuSubContent><div t0MenuItem value="four" id="brand-four">Four</div></div>
          </ng-container>
        </div>
      </ng-container>
      <ng-container t0Menu>
        <button t0MenuTrigger variant="outline" class="w-fit" id="lazy-trigger">Lazy</button>
        <div t0MenuContent id="lazy-menu">
          <ng-container *t0PopupLazy>
            <span t0MenuHighlight id="lazy-fill"></span>
            <div t0MenuCheckboxItem value="ruler" id="ruler" defaultChecked>Ruler</div>
            <div t0MenuCheckboxItem value="grid" id="grid">Grid</div>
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
