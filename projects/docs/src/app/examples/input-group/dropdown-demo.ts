import { Component } from '@angular/core';
import { LucideChevronDown, LucideEllipsis } from '@lucide/angular';
import { buttonVariants } from '@/components/ui/button/button';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { InputGroup, InputGroupAddon, InputGroupInput, inputGroupButtonVariants } from '@/components/ui/input-group/input-group';
import { PopupLazy } from '@/lib/popup';
import { cn } from '@/lib/utils';

// A menu trigger is a ui-sdk part, so it takes the input group button's classes instead of being a
// t0InputGroupButton: one element holds one ui-sdk part.
@Component({
  selector: 'docs-input-group-dropdown-demo',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    LucideChevronDown,
    LucideEllipsis,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div class="grid w-full max-w-sm gap-4">
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="File name" placeholder="Enter file name" />
        <div t0InputGroupAddon align="inline-end">
          <ng-container t0Menu>
            <button t0MenuTrigger [class]="iconButton" aria-label="More">
              <svg lucideEllipsis />
            </button>
            <div t0MenuContent align="end" [sideOffset]="8" [alignOffset]="-4">
              <ng-container *t0PopupLazy>
                <div t0MenuGroup>
                  <div t0MenuItem value="settings">Settings</div>
                  <div t0MenuItem value="copy-path">Copy path</div>
                  <div t0MenuItem value="open-location">Open location</div>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Search query" placeholder="Enter search query" />
        <div t0InputGroupAddon align="inline-end">
          <ng-container t0Menu>
            <button t0MenuTrigger [class]="textButton">Search In... <svg lucideChevronDown class="size-3" /></button>
            <div t0MenuContent align="end" [sideOffset]="8" [alignOffset]="-4">
              <ng-container *t0PopupLazy>
                <div t0MenuGroup>
                  <div t0MenuItem value="documentation">Documentation</div>
                  <div t0MenuItem value="blog-posts">Blog Posts</div>
                  <div t0MenuItem value="changelog">Changelog</div>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
})
export class InputGroupDropdownDemo {
  protected readonly iconButton = cn(buttonVariants({ variant: 'ghost' }), inputGroupButtonVariants({ size: 'icon-xs' }));
  protected readonly textButton = cn(buttonVariants({ variant: 'ghost' }), inputGroupButtonVariants({ size: 'xs' }), 'pr-1.5! text-xs');
}
