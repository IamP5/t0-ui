import { Component, signal } from '@angular/core';
import {
  LucideCalculator,
  LucideCalendar,
  LucideCreditCard,
  LucideFaceSlightlySmiling,
  LucideSettings,
  LucideUser,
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
  selector: 'docs-command-groups-demo',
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
    LucideCalculator,
    LucideCalendar,
    LucideCreditCard,
    LucideFaceSlightlySmiling,
    LucideSettings,
    LucideUser,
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
              <div t0CommandGroup heading="Suggestions">
                <div t0CommandItem value="calendar">
                  <svg lucideCalendar />
                  <span>Calendar</span>
                </div>
                <div t0CommandItem value="emoji">
                  <svg lucideFaceSlightlySmiling />
                  <span>Search Emoji</span>
                </div>
                <div t0CommandItem value="calculator">
                  <svg lucideCalculator />
                  <span>Calculator</span>
                </div>
              </div>
              <div t0CommandSeparator></div>
              <div t0CommandGroup heading="Settings">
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
              </div>
            </div>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class CommandGroupsDemo {
  protected readonly open = signal(false);
}
