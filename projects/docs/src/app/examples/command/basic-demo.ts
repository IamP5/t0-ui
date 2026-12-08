import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command/command';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-command-basic-demo',
  imports: [Button, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, PopupLazy],
  template: `
    <div class="flex flex-col gap-4">
      <button t0Button variant="outline" class="w-fit" (action)="open.set(true)">Open Menu</button>
      <div t0CommandDialog [open]="open()" (openChange)="open.set($event)">
        <ng-container *t0PopupLazy>
          <div t0Command (action)="open.set(false)">
            <div t0CommandInput placeholder="Type a command or search..."></div>
            <div t0CommandEmpty>No results found.</div>
            <div t0CommandList>
              <div t0CommandGroup heading="Suggestions">
                <div t0CommandItem value="calendar">Calendar</div>
                <div t0CommandItem value="emoji">Search Emoji</div>
                <div t0CommandItem value="calculator">Calculator</div>
              </div>
            </div>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class CommandBasicDemo {
  protected readonly open = signal(false);
}
