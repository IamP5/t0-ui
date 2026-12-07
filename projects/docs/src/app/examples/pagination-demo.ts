import { Component } from '@angular/core';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination/pagination';

@Component({
  selector: 'docs-pagination-demo',
  imports: [
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
  ],
  template: `
    <nav t0Pagination>
      <ul t0PaginationContent>
        <li t0PaginationItem>
          <a t0PaginationPrevious href="#"></a>
        </li>
        <li t0PaginationItem>
          <a t0PaginationLink href="#">1</a>
        </li>
        <li t0PaginationItem>
          <a t0PaginationLink href="#" isActive>2</a>
        </li>
        <li t0PaginationItem>
          <a t0PaginationLink href="#">3</a>
        </li>
        <li t0PaginationItem>
          <span t0PaginationEllipsis></span>
        </li>
        <li t0PaginationItem>
          <a t0PaginationNext href="#"></a>
        </li>
      </ul>
    </nav>
  `,
})
export class PaginationDemo {}
