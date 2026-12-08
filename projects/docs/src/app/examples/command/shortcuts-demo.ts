import { Component, signal } from '@angular/core';
import { LucideCreditCard, LucideSettings, LucideUser } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command/command';
import { PopupLazy } from '@/lib/popup';

// Each shortcut runs its command while the dialog is open, and the empty span shows its keys for the platform.
@Component({
  selector: 'docs-command-shortcuts-demo',
  imports: [
    Button,
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandShortcut,
    LucideCreditCard,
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
              <div t0CommandGroup heading="Settings">
                <div t0CommandItem value="profile" shortcut="mod+p">
                  <svg lucideUser />
                  <span>Profile</span>
                  <span t0CommandShortcut></span>
                </div>
                <div t0CommandItem value="billing" shortcut="mod+b">
                  <svg lucideCreditCard />
                  <span>Billing</span>
                  <span t0CommandShortcut></span>
                </div>
                <div t0CommandItem value="settings" shortcut="mod+s">
                  <svg lucideSettings />
                  <span>Settings</span>
                  <span t0CommandShortcut></span>
                </div>
              </div>
            </div>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class CommandShortcutsDemo {
  protected readonly open = signal(false);
}
