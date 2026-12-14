import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandHighlight,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command/command';
import { AutoSize } from '@/lib/auto-size';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-command-palette-demo',
  imports: [
    AutoSize,
    Button,
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandHighlight,
    CommandInput,
    CommandItem,
    CommandList,
    CommandShortcut,
    PopupLazy,
  ],
  template: `
    <button t0Button variant="outline" (action)="open.set(true)">Open Menu</button>
    <div t0CommandDialog [open]="open()" (openChange)="open.set($event)">
      <ng-container *t0PopupLazy>
        <div t0Command (action)="open.set(false)">
          <div t0CommandInput placeholder="Type a command or search..."></div>
          <div t0AutoSize class="motion-morph flow-root overflow-clip">
            <div>
              <div t0CommandEmpty class="motion-fade data-empty:motion-enter">No results found.</div>
              <div t0CommandList>
                <span t0CommandHighlight></span>
                @for (group of groups; track group.heading) {
                  <div t0CommandGroup [heading]="group.heading">
                    @for (command of group.commands; track command.value) {
                      <div t0CommandItem [value]="command.value" [shortcut]="command.shortcut">
                        {{ command.label }}
                        @if (command.shortcut) {
                          <span t0CommandShortcut></span>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class CommandPaletteDemo {
  protected readonly open = signal(false);
  protected readonly groups = [
    {
      heading: 'Files',
      commands: [
        { value: 'new-file', label: 'New file', shortcut: 'alt+n' },
        { value: 'rename-file', label: 'Rename file', shortcut: undefined },
        { value: 'duplicate-file', label: 'Duplicate file', shortcut: undefined },
      ],
    },
    {
      heading: 'View',
      commands: [
        { value: 'toggle-sidebar', label: 'Toggle sidebar', shortcut: 'alt+s' },
        { value: 'zoom-in', label: 'Zoom in', shortcut: undefined },
        { value: 'zoom-out', label: 'Zoom out', shortcut: undefined },
      ],
    },
  ];
}
