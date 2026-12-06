import { Component, afterNextRender } from '@angular/core';
import { MenuContent as MenuContentPrimitive } from '@ui-sdk/angular/menu';
import { PopupLazy } from '@/lib/popup';
import { Button } from '@/components/ui/button/button';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/menu/menu';
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

type Bench = 'kept' | 't0lazy' | 'lazy' | 'none';

declare global {
  interface Window {
    __bench?: { mode: Bench; stableAt: number; nodes: number; visible: DocumentVisibilityState };
  }
}

@Component({
  selector: 'app-popups-lab',
  imports: [
    Button,
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuContentPrimitive,
    MenuGroup,
    MenuItem,
    MenuLabel,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuShortcut,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    Popover,
    PopoverArrow,
    PopoverClose,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
    PopupLazy,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    @if (bench) {
      <h1 class="text-2xl font-semibold">Bench: {{ bench }}</h1>
      <table class="text-sm">
        <tbody>
          @for (row of rows; track row) {
            <tr>
              <td class="pe-4">Row {{ row }}</td>
              <td>
                @switch (bench) {
                  @case ('kept') {
                    <ng-container t0Menu>
                      <button t0MenuTrigger variant="ghost" size="sm" [attr.aria-label]="'Actions for row ' + row">...</button>
                      <div t0MenuContent>
                        @for (item of items; track item) {
                          <div t0MenuItem [value]="item">{{ item }}</div>
                        }
                      </div>
                    </ng-container>
                  }
                  @case ('t0lazy') {
                    <ng-container t0Menu>
                      <button t0MenuTrigger variant="ghost" size="sm" [attr.aria-label]="'Actions for row ' + row">...</button>
                      <div t0MenuContent>
                        <ng-container *t0PopupLazy>
                          @for (item of items; track item) {
                            <div t0MenuItem [value]="item">{{ item }}</div>
                          }
                        </ng-container>
                      </div>
                    </ng-container>
                  }
                  @case ('lazy') {
                    <ng-container t0Menu>
                      <button t0MenuTrigger variant="ghost" size="sm" [attr.aria-label]="'Actions for row ' + row">...</button>
                      <div *uiMenuContent [class]="menuContentClasses">
                        @for (item of items; track item) {
                          <div t0MenuItem [value]="item">{{ item }}</div>
                        }
                      </div>
                    </ng-container>
                  }
                  @default {
                    <button t0Button variant="ghost" size="sm" [attr.aria-label]="'Actions for row ' + row">...</button>
                  }
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    } @else {
      <div class="flex flex-col gap-12 pb-[60vh]">
        <h1 class="text-2xl font-semibold">Popups lab</h1>

        <section class="flex flex-col gap-4">
          <h2 class="text-lg font-medium">Popover</h2>
          <div class="flex flex-wrap gap-2">
            @for (side of sides; track side) {
              <ng-container t0Popover>
                <button t0PopoverTrigger variant="outline" [attr.data-lab]="'popover-' + side">{{ side }}</button>
                <div t0PopoverContent [side]="side">
                  <div t0PopoverArrow></div>
                  <div t0PopoverHeader>
                    <h2 t0PopoverTitle>Dimensions</h2>
                    <p t0PopoverDescription>Set the dimensions for the layer.</p>
                  </div>
                  <label class="flex items-center justify-between gap-2 text-sm">
                    Width
                    <input class="h-7 w-32 rounded-md border bg-transparent px-2" value="100%" />
                  </label>
                  <button t0PopoverClose variant="secondary" size="sm" class="self-end">Done</button>
                </div>
              </ng-container>
            }
          </div>
        </section>

        <section class="flex flex-col gap-4">
          <h2 class="text-lg font-medium">Tooltip</h2>
          <div class="flex flex-wrap gap-2">
            @for (side of sides; track side) {
              <ng-container t0Tooltip>
                <button t0Button t0TooltipTrigger variant="outline" [attr.data-lab]="'tooltip-' + side">{{ side }}</button>
                <div t0TooltipContent [side]="side">Add to library</div>
              </ng-container>
            }
            <ng-container t0Tooltip>
              <button t0Button t0TooltipTrigger variant="outline" size="icon" data-lab="tooltip-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              <div t0TooltipContent>New file</div>
            </ng-container>
          </div>
        </section>

        <section class="flex flex-col gap-4">
          <h2 class="text-lg font-medium">Menu</h2>
          <ng-container t0Menu (action)="last = $event.value">
            <ng-container t0Tooltip>
              <button t0MenuTrigger t0TooltipTrigger variant="outline" class="w-fit" data-lab="menu">Edit</button>
              <div t0TooltipContent>Edit actions</div>
            </ng-container>
            <div t0MenuContent class="w-56">
              <div t0MenuGroup>
                <div t0MenuLabel>History</div>
                <div t0MenuItem value="undo" shortcut="mod+z">Undo <span t0MenuShortcut></span></div>
                <div t0MenuItem value="redo" shortcut="mod+shift+z">Redo <span t0MenuShortcut></span></div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuCheckboxItem value="wrap" defaultChecked>Word wrap</div>
              <div t0MenuCheckboxItem value="minimap">Minimap</div>
              <div t0MenuSeparator></div>
              <div t0MenuRadioGroup defaultValue="spaces">
                <div t0MenuLabel>Indent</div>
                <div t0MenuRadioItem value="spaces">Spaces</div>
                <div t0MenuRadioItem value="tabs">Tabs</div>
              </div>
              <div t0MenuSeparator></div>
              <ng-container t0MenuSub>
                <div t0MenuSubTrigger>Find</div>
                <div t0MenuSubContent>
                  <div t0MenuItem value="find">Find in file</div>
                  <div t0MenuItem value="replace">Replace</div>
                </div>
              </ng-container>
              <div t0MenuItem value="delete" destructive>Delete line</div>
            </div>
          </ng-container>
          <output class="text-sm text-muted-foreground" data-lab="menu-last">Last action: {{ last }}</output>
        </section>

        <section class="flex flex-col gap-4">
          <h2 class="text-lg font-medium">Near the edge</h2>
          <div class="flex justify-end gap-2">
            <ng-container t0Menu>
              <button t0MenuTrigger variant="outline" data-lab="edge-menu">Right edge menu</button>
              <div t0MenuContent align="end">
                @for (item of items; track item) {
                  <div t0MenuItem [value]="item">{{ item }}</div>
                }
              </div>
            </ng-container>
          </div>
        </section>
      </div>
    }
  `,
})
export class PopupsLab {
  protected readonly bench = new URLSearchParams(location.search).get('bench') as Bench | null;
  protected readonly rows = Array.from({ length: 200 }, (_, i) => i + 1);
  protected readonly items = ['Edit', 'Duplicate', 'Archive', 'Move', 'Share', 'Delete'];
  protected readonly sides = ['top', 'right', 'bottom', 'left'] as const;
  protected readonly menuContentClasses =
    'motion-presence motion-fade motion-zoom motion-slide max-h-(--available-height) min-w-32 overflow-x-hidden overflow-y-auto rounded-lg border-0 bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none';
  protected last = '';

  constructor() {
    afterNextRender(() => {
      const mode = this.bench;
      if (!mode) return;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          window.__bench = {
            mode,
            stableAt: performance.now(),
            nodes: document.getElementsByTagName('*').length,
            visible: document.visibilityState,
          };
        }),
      );
    });
  }
}
