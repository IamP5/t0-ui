import { Component, signal } from '@angular/core';
import { LucideArchive, LucideCopy, LucideFolderInput, LucidePencil, LucideTrash } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-highlight-demo',
  imports: [
    LucideArchive,
    LucideCopy,
    LucideFolderInput,
    LucidePencil,
    LucideTrash,
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Document</button>
      <div t0MenuContent class="w-48">
        <ng-container *t0PopupLazy>
          <span t0MenuHighlight></span>
          <div t0MenuGroup>
            <div t0MenuItem value="rename"><svg lucidePencil /> Rename</div>
            <div t0MenuItem value="duplicate"><svg lucideCopy /> Duplicate</div>
            <ng-container t0MenuSub>
              <div t0MenuSubTrigger><svg lucideFolderInput /> Move to</div>
              <div t0MenuSubContent>
                <span t0MenuHighlight></span>
                <div t0MenuItem value="drafts">Drafts</div>
                <div t0MenuItem value="shared">Shared</div>
                <div t0MenuItem value="templates">Templates</div>
              </div>
            </ng-container>
            <div t0MenuItem value="archive"><svg lucideArchive /> Archive</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>Show</div>
            <div t0MenuCheckboxItem value="outline" [(checked)]="outline">Outline</div>
            <div t0MenuCheckboxItem value="comments" [(checked)]="comments">Comments</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the document">
            <svg lucideTrash /> Delete
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuHighlightDemo {
  protected readonly outline = signal(true);
  protected readonly comments = signal(false);
}
