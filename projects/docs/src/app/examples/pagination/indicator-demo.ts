import { Component, signal } from '@angular/core';
import {
  Pagination,
  PaginationContent,
  PaginationIndicator,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination/pagination';

@Component({
  selector: 'docs-pagination-indicator-demo',
  imports: [
    Pagination,
    PaginationContent,
    PaginationIndicator,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
  ],
  template: `
    <nav t0Pagination>
      <span t0PaginationIndicator></span>
      <ul t0PaginationContent>
        <li t0PaginationItem>
          <a t0PaginationPrevious href="#" [disabled]="page() === 1" (click)="open($event, page() - 1)"></a>
        </li>
        @for (number of pages; track number) {
          <li t0PaginationItem>
            <a t0PaginationLink href="#" [isActive]="number === page()" (click)="open($event, number)">{{ number }}</a>
          </li>
        }
        <li t0PaginationItem>
          <a t0PaginationNext href="#" [disabled]="page() === pages.length" (click)="open($event, page() + 1)"></a>
        </li>
      </ul>
    </nav>
  `,
})
export class PaginationIndicatorDemo {
  protected readonly pages = [1, 2, 3, 4, 5];
  protected readonly page = signal(2);

  // These pages have no address, so the link does not go to its `href`. With the router, write
  // `routerLink` in place of `href` and `(click)`.
  protected open(event: Event, page: number) {
    event.preventDefault();
    // A click on a disabled step gets here too.
    if (this.pages.includes(page)) this.page.set(page);
  }
}
