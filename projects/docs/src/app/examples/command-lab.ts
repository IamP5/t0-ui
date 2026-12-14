import { Component, signal } from '@angular/core';
import { LucideCalendar, LucideSettings, LucideUser } from '@lucide/angular';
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
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command/command';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-command-lab',
  imports: [
    Button,
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandHighlight,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
    LucideCalendar,
    LucideSettings,
    LucideUser,
    PopupLazy,
  ],
  template: `
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center gap-2">
        <button t0Button variant="outline" (action)="palette.set(true)">Open palette</button>
        <button t0Button variant="outline" (action)="closable.set(true)">Open page finder</button>
        <p class="text-sm text-muted-foreground" role="status">Last run: {{ last() || 'nothing' }}</p>
      </div>

      <div t0CommandDialog [open]="palette()" (openChange)="palette.set($event)">
        <ng-container *t0PopupLazy>
          <div t0Command (action)="run($event.value)">
            <div t0CommandInput placeholder="Search commands..."></div>
            <div t0CommandEmpty>No results found.</div>
            <div t0CommandList>
              <div t0CommandGroup heading="Suggestions">
                <div t0CommandItem value="calendar">
                  <svg lucideCalendar />
                  <span>Calendar</span>
                </div>
                <div t0CommandItem value="profile">
                  <svg lucideUser />
                  <span>Profile</span>
                </div>
                <div t0CommandItem value="settings" disabled>
                  <svg lucideSettings />
                  <span>Settings</span>
                </div>
              </div>
            </div>
          </div>
        </ng-container>
      </div>

      <div
        t0CommandDialog
        title="Go to"
        description="A dialog that draws its close button."
        showCloseButton
        class="sm:max-w-md"
        [open]="closable()"
        (openChange)="closable.set($event)"
      >
        <ng-container *t0PopupLazy>
          <div t0Command (action)="run($event.value)">
            <div t0CommandInput placeholder="Find a page..."></div>
            <div t0CommandList>
              <div t0CommandItem value="home">Home</div>
              <div t0CommandItem value="inbox">Inbox</div>
            </div>
          </div>
        </ng-container>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div t0Command class="rounded-lg border" [loop]="false" (action)="run($event.value)">
          <div t0CommandInput placeholder="Filter actions..."></div>
          <div t0CommandEmpty>No action has that name.</div>
          <div t0CommandList>
            <div t0CommandGroup>
              <div t0CommandItem value="copy" shortcut="alt+shift+c">
                Copy
                <span t0CommandShortcut></span>
              </div>
              <div t0CommandItem value="paste" shortcut="alt+shift+v">
                Paste
                <span t0CommandShortcut></span>
              </div>
            </div>
            <div t0CommandSeparator></div>
            <div t0CommandGroup heading="More">
              <div t0CommandItem value="rename" [keywords]="['title', 'name']">Rename</div>
            </div>
          </div>
        </div>

        <div t0Command class="rounded-lg border" [autoHighlight]="false">
          <div t0CommandInput placeholder="Search is off" disabled></div>
          <div t0CommandList>
            <div t0CommandItem value="archive">Archive</div>
            <div t0CommandItem value="restore">Restore</div>
          </div>
        </div>

        <div t0Command class="rounded-lg border" (action)="run($event.value)">
          <div t0CommandInput placeholder="Find a setting..."></div>
          <div t0CommandEmpty>No setting has that name.</div>
          <div t0CommandList>
            <span t0CommandHighlight></span>
            <div t0CommandGroup heading="Highlight">
              <div t0CommandItem value="appearance">Appearance</div>
              <div t0CommandItem value="language" disabled>Language</div>
              <div t0CommandItem value="privacy">Privacy</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CommandLab {
  protected readonly palette = signal(false);
  protected readonly closable = signal(false);
  protected readonly last = signal('');

  protected run(value: string): void {
    this.last.set(value);
    this.palette.set(false);
    this.closable.set(false);
  }
}
