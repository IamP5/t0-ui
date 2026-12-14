import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Pagination, PaginationContent, PaginationIndicator, PaginationItem, PaginationLink } from '@/components/ui/pagination/pagination';

// `plain-…` is the same pagination without an indicator, whose links have to look the same.
@Component({
  selector: 'app-root',
  imports: [Pagination, PaginationContent, PaginationIndicator, PaginationItem, PaginationLink],
  template: `
    <div class="flex flex-col gap-6 p-10">
      <button id="before">Before</button>
      @for (prefix of ['', 'plain-']; track prefix) {
        <nav t0Pagination [attr.aria-label]="prefix + 'pages'">
          @if (!prefix) {
            <span id="fill" t0PaginationIndicator></span>
          }
          <ul t0PaginationContent>
            @for (number of [1, 2, 3, 4]; track number) {
              <li t0PaginationItem>
                <a
                  t0PaginationLink
                  href="#"
                  [size]="number === 4 ? 'default' : 'icon'"
                  [id]="prefix + 'page-' + number"
                  [isActive]="number === page()"
                  [disabled]="disabled()"
                  (click)="$event.preventDefault(); page.set(number)"
                  >{{ number === 4 ? 'The last page' : number }}</a
                >
              </li>
            }
          </ul>
        </nav>
      }
    </div>
  `,
})
export class App {
  readonly page = signal(2);
  readonly disabled = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
