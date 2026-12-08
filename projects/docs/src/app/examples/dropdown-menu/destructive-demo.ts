import { Component } from '@angular/core';
import { LucidePencil, LucideShare, LucideTrash } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-destructive-demo',
  imports: [Menu, MenuContent, MenuGroup, MenuItem, MenuSeparator, MenuTrigger, PopupLazy, LucidePencil, LucideShare, LucideTrash],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Actions</button>
      <div t0MenuContent>
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuItem value="edit"><svg lucidePencil /> Edit</div>
            <div t0MenuItem value="share"><svg lucideShare /> Share</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the item">
              <svg lucideTrash /> Delete
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuDestructiveDemo {}
