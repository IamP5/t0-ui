import { Component } from '@angular/core';
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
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
  selector: 'docs-menubar-demo',
  imports: [
    Menubar,
    MenubarCheckboxItem,
    MenubarContent,
    MenubarGroup,
    MenubarItem,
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
    <div t0Menubar class="w-72" aria-label="Browser">
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>File</button>
        <div t0MenubarContent>
          <div t0MenubarGroup>
            <div t0MenubarItem value="new-tab" shortcut="mod+t">New Tab <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="new-window" shortcut="mod+n">New Window <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="new-incognito-window" disabled>New Incognito Window</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <ng-container t0MenubarSub>
              <div t0MenubarSubTrigger>Share</div>
              <div t0MenubarSubContent>
                <div t0MenubarGroup>
                  <div t0MenubarItem value="email-link">Email link</div>
                  <div t0MenubarItem value="messages">Messages</div>
                  <div t0MenubarItem value="notes">Notes</div>
                </div>
              </div>
            </ng-container>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="print" shortcut="mod+p">Print... <span t0MenubarShortcut></span></div>
          </div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Edit</button>
        <div t0MenubarContent>
          <div t0MenubarGroup>
            <div t0MenubarItem value="undo" shortcut="mod+z">Undo <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="redo" shortcut="mod+shift+z">Redo <span t0MenubarShortcut></span></div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <ng-container t0MenubarSub>
              <div t0MenubarSubTrigger>Find</div>
              <div t0MenubarSubContent>
                <div t0MenubarGroup>
                  <div t0MenubarItem value="search-the-web">Search the web</div>
                </div>
                <div t0MenubarSeparator></div>
                <div t0MenubarGroup>
                  <div t0MenubarItem value="find">Find...</div>
                  <div t0MenubarItem value="find-next">Find Next</div>
                  <div t0MenubarItem value="find-previous">Find Previous</div>
                </div>
              </div>
            </ng-container>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="cut">Cut</div>
            <div t0MenubarItem value="copy">Copy</div>
            <div t0MenubarItem value="paste">Paste</div>
          </div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>View</button>
        <div t0MenubarContent class="w-44">
          <div t0MenubarGroup>
            <div t0MenubarCheckboxItem value="bookmarks-bar">Bookmarks Bar</div>
            <div t0MenubarCheckboxItem value="full-urls" defaultChecked>Full URLs</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="reload" shortcut="mod+r" inset>Reload <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="force-reload" shortcut="mod+shift+r" disabled inset>
              Force Reload <span t0MenubarShortcut></span>
            </div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="toggle-fullscreen" inset>Toggle Fullscreen</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="hide-sidebar" inset>Hide Sidebar</div>
          </div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Profiles</button>
        <div t0MenubarContent>
          <div t0MenubarRadioGroup defaultValue="benoit">
            <div t0MenubarRadioItem value="andy">Andy</div>
            <div t0MenubarRadioItem value="benoit">Benoit</div>
            <div t0MenubarRadioItem value="Luis">Luis</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="edit" inset>Edit...</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="add-profile" inset>Add Profile...</div>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class MenubarDemo {}
