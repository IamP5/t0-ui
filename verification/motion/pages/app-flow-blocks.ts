import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Comments01 } from '@/blocks/comments-01';
import { CookieConsent01 } from '@/blocks/cookie-consent-01';
import { FileUpload01 } from '@/blocks/file-upload-01';
import { Filters01 } from '@/blocks/filters-01';
import { PageHeader01 } from '@/blocks/page-header-01';

export type Block = 'comments' | 'cookies' | 'files' | 'filters' | 'header';

@Component({
  selector: 'app-root',
  imports: [Comments01, CookieConsent01, FileUpload01, Filters01, PageHeader01],
  template: `
    @switch (block()) {
      @case ('comments') { <t0-comments-01 /> }
      @case ('cookies') {
        <t0-cookie-consent-01 />
        <div class="h-[200vh]"></div>
      }
      @case ('files') { <t0-file-upload-01 /> }
      @case ('filters') { <t0-filters-01 /> }
      @case ('header') { <t0-page-header-01 /> }
    }
  `,
})
export class App {
  /** The block on the page. Each one fills the window. */
  readonly block = signal<Block | null>(null);

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  /** Gives the zone a file that is too large, as a drop does. */
  refuse(): void {
    const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
    const files = new DataTransfer();
    files.items.add(new File([new Uint8Array(25_000_001)], 'Film.mov'));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
