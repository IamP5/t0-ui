import { Component } from '@angular/core';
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

@Component({
  selector: 'docs-menubar-lab',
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
    <div class="flex flex-col items-start gap-6">
      <div t0Menubar aria-label="Editor">
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Document</button>
          <div t0MenubarContent class="w-56">
            <div t0MenubarGroup>
              <div t0MenubarLabel>History</div>
              <div t0MenubarItem value="undo" shortcut="mod+z">Undo <span t0MenubarShortcut></span></div>
              <div t0MenubarItem value="redo" shortcut="mod+shift+z">Redo <span t0MenubarShortcut></span></div>
            </div>
            <div t0MenubarSeparator></div>
            <ng-container t0MenubarSub>
              <div t0MenubarSubTrigger>Export</div>
              <div t0MenubarSubContent>
                <div t0MenubarItem value="pdf">PDF</div>
                <div t0MenubarItem value="markdown">Markdown</div>
              </div>
            </ng-container>
            <div t0MenubarItem value="rename" disabled>Rename</div>
            <div t0MenubarSeparator></div>
            <div t0MenubarItem value="delete" variant="destructive" data-agent-confirm="Deletes the document">
              Delete document
            </div>
          </div>
        </ng-container>
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Layout</button>
          <div t0MenubarContent class="w-52">
            <div t0MenubarGroup>
              <div t0MenubarLabel inset>Panels</div>
              <div t0MenubarCheckboxItem value="sidebar" defaultChecked>Sidebar</div>
              <div t0MenubarCheckboxItem value="minimap">Minimap</div>
              <div t0MenubarItem value="zoom-in" inset>Zoom in</div>
              <div t0MenubarItem value="zoom-out" inset disabled>Zoom out</div>
            </div>
            <div t0MenubarSeparator></div>
            <div t0MenubarRadioGroup defaultValue="comfortable">
              <div t0MenubarLabel inset>Density</div>
              <div t0MenubarRadioItem value="comfortable">Comfortable</div>
              <div t0MenubarRadioItem value="compact">Compact</div>
            </div>
            <div t0MenubarSeparator></div>
            <ng-container t0MenubarSub>
              <div t0MenubarSubTrigger inset>More tools</div>
              <div t0MenubarSubContent>
                <div t0MenubarItem value="inspect">Inspect</div>
                <div t0MenubarItem value="reset" variant="destructive">Reset layout</div>
              </div>
            </ng-container>
          </div>
        </ng-container>
        <ng-container t0MenubarMenu>
          <button t0MenubarTrigger disabled>Plugins</button>
          <div t0MenubarContent>
            <div t0MenubarItem value="browse">Browse</div>
          </div>
        </ng-container>
      </div>

      <div t0Menubar orientation="vertical" aria-label="Sections" class="h-auto flex-col items-stretch">
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Account</button>
          <div t0MenubarContent side="right" align="start">
            <div t0MenubarItem value="profile">Profile</div>
            <div t0MenubarItem value="billing">Billing</div>
          </div>
        </ng-container>
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Team</button>
          <div t0MenubarContent side="right" align="start">
            <div t0MenubarItem value="members">Members</div>
            <div t0MenubarItem value="invite">Invite</div>
          </div>
        </ng-container>
      </div>

      <div t0Menubar disabled aria-label="Archive">
        <ng-container t0MenubarMenu>
          <button t0MenubarTrigger>Restore</button>
          <div t0MenubarContent>
            <div t0MenubarItem value="latest">Latest version</div>
          </div>
        </ng-container>
        <ng-container t0MenubarMenu>
          <button t0MenubarTrigger>Compare</button>
          <div t0MenubarContent>
            <div t0MenubarItem value="previous">Previous version</div>
          </div>
        </ng-container>
      </div>

      <div t0Menubar aria-label="Highlight">
        <span t0MenubarHighlight></span>
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Page</button>
          <div t0MenubarContent class="w-52">
            <span t0MenubarContentHighlight></span>
            <div t0MenubarItem value="cut" shortcut="mod+x">Cut <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="paste" disabled>Paste</div>
            <div t0MenubarSeparator></div>
            <div t0MenubarCheckboxItem value="ruler" defaultChecked>Ruler</div>
            <div t0MenubarRadioGroup defaultValue="page">
              <div t0MenubarLabel inset>Zoom</div>
              <div t0MenubarRadioItem value="page">Whole page</div>
              <div t0MenubarRadioItem value="width">Page width</div>
            </div>
            <div t0MenubarSeparator></div>
            <ng-container t0MenubarSub>
              <div t0MenubarSubTrigger>Print</div>
              <div t0MenubarSubContent>
                <span t0MenubarContentHighlight></span>
                <div t0MenubarItem value="one">One page</div>
                <div t0MenubarItem value="every">Every page</div>
              </div>
            </ng-container>
            <div t0MenubarItem value="remove" variant="destructive" data-agent-confirm="Removes the page">Remove page</div>
          </div>
        </ng-container>
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Color</button>
          <div t0MenubarContent class="[--accent:var(--primary)] [--accent-foreground:var(--primary-foreground)]">
            <span t0MenubarContentHighlight></span>
            <div t0MenubarItem value="fill" shortcut="mod+f">Fill <span t0MenubarShortcut></span></div>
            <div t0MenubarCheckboxItem value="outline" defaultChecked>Outline</div>
          </div>
        </ng-container>
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Plain</button>
          <div t0MenubarContent>
            <div t0MenubarItem value="first">First</div>
            <div t0MenubarItem value="second">Second</div>
          </div>
        </ng-container>
        <ng-container t0MenubarMenu>
          <button t0MenubarTrigger disabled>Off</button>
          <div t0MenubarContent>
            <div t0MenubarItem value="never">Never</div>
          </div>
        </ng-container>
      </div>

      <div t0Menubar orientation="vertical" aria-label="Mailbox" class="h-auto flex-col items-stretch">
        <span t0MenubarHighlight></span>
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Inbox</button>
          <div t0MenubarContent side="right" align="start">
            <div t0MenubarItem value="unread">Unread</div>
          </div>
        </ng-container>
        <ng-container t0MenubarMenu (action)="last = $event.value">
          <button t0MenubarTrigger>Calendar</button>
          <div t0MenubarContent side="right" align="start">
            <div t0MenubarItem value="today">Today</div>
          </div>
        </ng-container>
      </div>

      <output class="text-sm text-muted-foreground">Last action: {{ last }}</output>
    </div>
  `,
})
export class MenubarLab {
  protected last = '';
}
