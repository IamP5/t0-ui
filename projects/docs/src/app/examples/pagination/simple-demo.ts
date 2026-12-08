import { Component } from '@angular/core';
import { Pagination, PaginationContent, PaginationItem, PaginationLink } from '@/components/ui/pagination/pagination';

@Component({
  selector: 'docs-pagination-simple-demo',
  imports: [Pagination, PaginationContent, PaginationItem, PaginationLink],
  template: `
    <nav t0Pagination>
      <ul t0PaginationContent>
        @for (page of pages; track page) {
          <li t0PaginationItem>
            <a t0PaginationLink href="#" [isActive]="page === 2">{{ page }}</a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class PaginationSimpleDemo {
  protected readonly pages = [1, 2, 3, 4, 5];
}
