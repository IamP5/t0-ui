import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuHighlight,
  MenuItem,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

@Component({
  selector: 'docs-dropdown-menu-lab',
  imports: [
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuGroup,
    MenuHighlight,
    MenuItem,
    MenuGroupLabel,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuShortcut,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex items-start justify-between gap-2">
        <ng-container t0Menu (action)="last = $event.value">
          <ng-container t0Tooltip>
            <button t0MenuTrigger t0TooltipTrigger variant="outline" class="w-fit">Edit</button>
            <div t0TooltipContent data-agent-hidden>Undo, redo and more</div>
          </ng-container>
          <div t0MenuContent class="w-56">
            <div t0MenuGroup>
              <div t0MenuGroupLabel>History</div>
              <div t0MenuItem value="undo" shortcut="mod+z">Undo <span t0MenuShortcut></span></div>
              <div t0MenuItem value="redo" shortcut="mod+shift+z">Redo <span t0MenuShortcut></span></div>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuCheckboxItem value="wrap" defaultChecked>Word wrap</div>
            <div t0MenuCheckboxItem value="minimap">Minimap</div>
            <div t0MenuSeparator></div>
            <div t0MenuRadioGroup defaultValue="spaces">
              <div t0MenuGroupLabel>Indent</div>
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
            <div t0MenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the current line">Delete line</div>
          </div>
        </ng-container>
        <ng-container t0Menu (action)="last = $event.value">
          <button t0MenuTrigger variant="outline">Inset</button>
          <div t0MenuContent class="w-52">
            <div t0MenuGroup>
              <div t0MenuGroupLabel inset>View</div>
              <div t0MenuCheckboxItem value="sidebar" inset defaultChecked>Sidebar</div>
              <div t0MenuItem value="zoom-in" inset>Zoom in</div>
              <div t0MenuItem value="zoom-out" inset disabled>Zoom out</div>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuRadioGroup defaultValue="comfortable">
              <div t0MenuGroupLabel inset>Density</div>
              <div t0MenuRadioItem value="comfortable" inset>Comfortable</div>
              <div t0MenuRadioItem value="compact" inset>Compact</div>
            </div>
            <div t0MenuSeparator></div>
            <ng-container t0MenuSub>
              <div t0MenuSubTrigger inset>More tools</div>
              <div t0MenuSubContent>
                <div t0MenuItem value="inspect">Inspect</div>
                <div t0MenuItem value="reset" variant="destructive">Reset view</div>
              </div>
            </ng-container>
            <div t0MenuItem value="close" variant="destructive" inset>Close window</div>
          </div>
        </ng-container>
        <ng-container t0Menu>
          <button t0MenuTrigger variant="outline">Right edge menu</button>
          <div t0MenuContent align="end">
            <ng-container *t0PopupLazy>
              @for (item of items; track item) {
                <div t0MenuItem [value]="item" [attr.data-agent-confirm]="item === 'Delete' ? 'Deletes the item' : null">{{ item }}</div>
              }
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div class="flex items-start gap-2">
        @for (look of looks; track look) {
          <ng-container t0Menu (action)="last = $event.value">
            <button t0MenuTrigger variant="outline">{{ look }}</button>
            <div t0MenuContent class="w-52" [class]="look === 'Highlight' ? '' : '[--accent:var(--primary)] [--accent-foreground:var(--primary-foreground)]'">
              <span t0MenuHighlight></span>
              <div t0MenuItem value="cut" shortcut="mod+x">Cut <span t0MenuShortcut></span></div>
              <div t0MenuItem value="paste" disabled>Paste</div>
              <div t0MenuSeparator></div>
              <div t0MenuCheckboxItem value="ruler" defaultChecked>Ruler</div>
              <div t0MenuRadioGroup defaultValue="page">
                <div t0MenuGroupLabel>Zoom</div>
                <div t0MenuRadioItem value="page">Whole page</div>
                <div t0MenuRadioItem value="width">Page width</div>
              </div>
              <div t0MenuSeparator></div>
              <ng-container t0MenuSub>
                <div t0MenuSubTrigger>{{ look === 'Highlight' ? 'Export' : 'Share' }}</div>
                <div t0MenuSubContent>
                  <span t0MenuHighlight></span>
                  <div t0MenuItem value="pdf">PDF</div>
                  <div t0MenuItem value="text">Plain text</div>
                </div>
              </ng-container>
              <div t0MenuItem value="remove" variant="destructive" data-agent-confirm="Removes the page">Remove page</div>
            </div>
          </ng-container>
        }
      </div>
      <output class="text-sm text-muted-foreground">Last action: {{ last }}</output>
    </div>
  `,
})
export class DropdownMenuLab {
  protected readonly items = ['Edit', 'Duplicate', 'Archive', 'Move', 'Share', 'Delete'];
  protected readonly looks = ['Highlight', 'Another color'];
  protected last = '';
}
