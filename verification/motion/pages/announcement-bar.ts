import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
} from '@/components/ui/announcement-bar/announcement-bar';

@Component({
  selector: 'app-root',
  imports: [AnnouncementBar, AnnouncementBarClose, AnnouncementBarContent, AnnouncementBarItem],
  template: `
    <button id="before">Before</button>
    <div
      id="bar"
      t0AnnouncementBar
      class="mx-5 mt-5"
      [interval]="interval()"
      [align]="align()"
      [(open)]="open"
      [(item)]="item"
      (beforeOpenChange)="changes.push($event.reason + ' ' + $event.source)"
    >
      <div id="content" t0AnnouncementBarContent>
        @if (!gone()) {
          <div id="a" t0AnnouncementBarItem value="a">Short. <a id="link-a" href="#a">Link a</a></div>
        }
        <div id="b" t0AnnouncementBarItem value="b">
          <svg id="icon-b" viewBox="0 0 24 24"></svg>A longer message that needs more than one line when the window is as narrow as a phone. <a id="link-b" href="#b">Link b</a>
        </div>
        @if (gone()) {
          <div id="c" t0AnnouncementBarItem value="c">In place of the first.</div>
        }
      </div>
      <button id="close" t0AnnouncementBarClose></button>
    </div>
    <button id="after">After</button>
  `,
})
export class App {
  readonly interval = signal(600);
  readonly align = signal<'center' | 'start'>('center');
  readonly open = signal(true);
  readonly item = signal<string | undefined>(undefined);
  readonly gone = signal(false);
  readonly changes: string[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
