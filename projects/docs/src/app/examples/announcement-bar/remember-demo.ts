import { Component, signal } from '@angular/core';
import { createLocalStorage } from '@ui-sdk/core';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
} from '@/components/ui/announcement-bar/announcement-bar';
import { Button } from '@/components/ui/button/button';

// Give each message a new name, so a person who closed the last one sees the next one.
const MESSAGE = 'spring-survey';

@Component({
  selector: 'docs-announcement-bar-remember-demo',
  imports: [AnnouncementBar, AnnouncementBarClose, AnnouncementBarContent, AnnouncementBarItem, Button],
  host: { class: 'flex w-full flex-col items-center' },
  template: `
    <div t0AnnouncementBar class="mx-auto max-w-2xl" [open]="open()" (openChange)="close()">
      <div t0AnnouncementBarContent>
        <div t0AnnouncementBarItem>Close this bar and reload the page. It stays closed.</div>
      </div>
      <button t0AnnouncementBarClose></button>
    </div>
    @if (!open()) {
      <button t0Button variant="outline" size="sm" (action)="forget()">Forget that it was closed</button>
    }
  `,
})
export class AnnouncementBarRememberDemo {
  private readonly closed = createLocalStorage('closed-announcement');
  protected readonly open = signal(this.closed.get() !== MESSAGE);

  protected close() {
    this.closed.set(MESSAGE);
    this.open.set(false);
  }

  protected forget() {
    this.closed.remove();
    this.open.set(true);
  }
}
