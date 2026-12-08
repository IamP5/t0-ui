import { Component, signal } from '@angular/core';
import {
  LucideBell,
  LucideCalculator,
  LucideCalendar,
  LucideCircleQuestionMark,
  LucideClipboardPaste,
  LucideCode,
  LucideCopy,
  LucideCreditCard,
  LucideFileText,
  LucideFolder,
  LucideFolderPlus,
  LucideHouse,
  LucideImage,
  LucideInbox,
  LucideLayoutGrid,
  LucideList,
  LucidePlus,
  LucideScissors,
  LucideSettings,
  LucideTrash,
  LucideUser,
  LucideZoomIn,
  LucideZoomOut,
} from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command/command';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-command-scrollable-demo',
  imports: [
    Button,
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
    LucideBell,
    LucideCalculator,
    LucideCalendar,
    LucideCircleQuestionMark,
    LucideClipboardPaste,
    LucideCode,
    LucideCopy,
    LucideCreditCard,
    LucideFileText,
    LucideFolder,
    LucideFolderPlus,
    LucideHouse,
    LucideImage,
    LucideInbox,
    LucideLayoutGrid,
    LucideList,
    LucidePlus,
    LucideScissors,
    LucideSettings,
    LucideTrash,
    LucideUser,
    LucideZoomIn,
    LucideZoomOut,
    PopupLazy,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <button t0Button variant="outline" class="w-fit" (action)="open.set(true)">Open Menu</button>
      <div t0CommandDialog [open]="open()" (openChange)="open.set($event)">
        <ng-container *t0PopupLazy>
          <div t0Command (action)="open.set(false)">
            <div t0CommandInput placeholder="Type a command or search..."></div>
            <div t0CommandEmpty>No results found.</div>
            <div t0CommandList>
              <div t0CommandGroup heading="Navigation">
                <div t0CommandItem value="home">
                  <svg lucideHouse />
                  <span>Home</span>
                  <span t0CommandShortcut>⌘H</span>
                </div>
                <div t0CommandItem value="inbox">
                  <svg lucideInbox />
                  <span>Inbox</span>
                  <span t0CommandShortcut>⌘I</span>
                </div>
                <div t0CommandItem value="documents">
                  <svg lucideFileText />
                  <span>Documents</span>
                  <span t0CommandShortcut>⌘D</span>
                </div>
                <div t0CommandItem value="folders">
                  <svg lucideFolder />
                  <span>Folders</span>
                  <span t0CommandShortcut>⌘F</span>
                </div>
              </div>
              <div t0CommandSeparator></div>
              <div t0CommandGroup heading="Actions">
                <div t0CommandItem value="new-file">
                  <svg lucidePlus />
                  <span>New File</span>
                  <span t0CommandShortcut>⌘N</span>
                </div>
                <div t0CommandItem value="new-folder">
                  <svg lucideFolderPlus />
                  <span>New Folder</span>
                  <span t0CommandShortcut>⇧⌘N</span>
                </div>
                <div t0CommandItem value="copy">
                  <svg lucideCopy />
                  <span>Copy</span>
                  <span t0CommandShortcut>⌘C</span>
                </div>
                <div t0CommandItem value="cut">
                  <svg lucideScissors />
                  <span>Cut</span>
                  <span t0CommandShortcut>⌘X</span>
                </div>
                <div t0CommandItem value="paste">
                  <svg lucideClipboardPaste />
                  <span>Paste</span>
                  <span t0CommandShortcut>⌘V</span>
                </div>
                <div t0CommandItem value="delete">
                  <svg lucideTrash />
                  <span>Delete</span>
                  <span t0CommandShortcut>⌫</span>
                </div>
              </div>
              <div t0CommandSeparator></div>
              <div t0CommandGroup heading="View">
                <div t0CommandItem value="grid-view">
                  <svg lucideLayoutGrid />
                  <span>Grid View</span>
                </div>
                <div t0CommandItem value="list-view">
                  <svg lucideList />
                  <span>List View</span>
                </div>
                <div t0CommandItem value="zoom-in">
                  <svg lucideZoomIn />
                  <span>Zoom In</span>
                  <span t0CommandShortcut>⌘+</span>
                </div>
                <div t0CommandItem value="zoom-out">
                  <svg lucideZoomOut />
                  <span>Zoom Out</span>
                  <span t0CommandShortcut>⌘-</span>
                </div>
              </div>
              <div t0CommandSeparator></div>
              <div t0CommandGroup heading="Account">
                <div t0CommandItem value="profile">
                  <svg lucideUser />
                  <span>Profile</span>
                  <span t0CommandShortcut>⌘P</span>
                </div>
                <div t0CommandItem value="billing">
                  <svg lucideCreditCard />
                  <span>Billing</span>
                  <span t0CommandShortcut>⌘B</span>
                </div>
                <div t0CommandItem value="settings">
                  <svg lucideSettings />
                  <span>Settings</span>
                  <span t0CommandShortcut>⌘S</span>
                </div>
                <div t0CommandItem value="notifications">
                  <svg lucideBell />
                  <span>Notifications</span>
                </div>
                <div t0CommandItem value="help">
                  <svg lucideCircleQuestionMark />
                  <span>Help &amp; Support</span>
                </div>
              </div>
              <div t0CommandSeparator></div>
              <div t0CommandGroup heading="Tools">
                <div t0CommandItem value="calculator">
                  <svg lucideCalculator />
                  <span>Calculator</span>
                </div>
                <div t0CommandItem value="calendar">
                  <svg lucideCalendar />
                  <span>Calendar</span>
                </div>
                <div t0CommandItem value="image-editor">
                  <svg lucideImage />
                  <span>Image Editor</span>
                </div>
                <div t0CommandItem value="code-editor">
                  <svg lucideCode />
                  <span>Code Editor</span>
                </div>
              </div>
            </div>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class CommandScrollableDemo {
  protected readonly open = signal(false);
}
