import { Component } from '@angular/core';
import {
  LucideCalculator,
  LucideCalendar,
  LucideCreditCard,
  LucideFaceSlightlySmiling,
  LucideSettings,
  LucideUser,
} from '@lucide/angular';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command/command';

@Component({
  selector: 'docs-command-demo',
  imports: [
    Command,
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
  ],
  template: `
    <div t0Command class="max-w-sm rounded-lg border">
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
          <div t0CommandItem value="calculator" disabled>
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
  `,
})
export class CommandDemo {}
