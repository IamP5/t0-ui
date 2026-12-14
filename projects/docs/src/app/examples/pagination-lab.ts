import { Component } from '@angular/core';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationIndicator,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination/pagination';

@Component({
  selector: 'docs-pagination-lab',
  imports: [
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationIndicator,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
  ],
  template: `
    <div class="flex flex-col gap-6">
      <nav t0Pagination aria-label="Links only">
        <ul t0PaginationContent>
          <li t0PaginationItem><a t0PaginationLink href="#">1</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" isActive>2</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#">3</a></li>
          <li t0PaginationItem><span t0PaginationEllipsis></span></li>
          <li t0PaginationItem><a t0PaginationLink href="#">9</a></li>
        </ul>
      </nav>

      <nav t0Pagination aria-label="Steps only" class="mx-0 w-auto justify-start">
        <ul t0PaginationContent>
          <li t0PaginationItem><a t0PaginationPrevious href="#"></a></li>
          <li t0PaginationItem><a t0PaginationNext href="#"></a></li>
        </ul>
      </nav>

      <nav t0Pagination aria-label="Custom text">
        <ul t0PaginationContent>
          <li t0PaginationItem><a t0PaginationPrevious href="#" text="Older" aria-label="Older posts"></a></li>
          <li t0PaginationItem><a t0PaginationNext href="#" text="Newer" aria-label="Newer posts"></a></li>
        </ul>
      </nav>

      <nav t0Pagination aria-label="Disabled step">
        <ul t0PaginationContent>
          <li t0PaginationItem>
            <a t0PaginationPrevious disabled href="#" aria-label="Earlier results"></a>
          </li>
          <li t0PaginationItem><a t0PaginationLink href="#" isActive>21</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#">22</a></li>
          <li t0PaginationItem><a t0PaginationLink disabled href="#">23</a></li>
          <li t0PaginationItem><a t0PaginationNext href="#" aria-label="Later results"></a></li>
        </ul>
      </nav>

      <nav t0Pagination aria-label="Active step">
        <ul t0PaginationContent>
          <li t0PaginationItem>
            <a t0PaginationPrevious href="#" isActive aria-label="Previous chapter"></a>
          </li>
          <li t0PaginationItem><a t0PaginationNext href="#" isActive aria-label="Next chapter"></a></li>
        </ul>
      </nav>

      <nav t0Pagination aria-label="Link sizes">
        <ul t0PaginationContent class="gap-2">
          <li t0PaginationItem><a t0PaginationLink href="#" size="icon-xs">31</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" size="icon-sm">32</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" size="icon">33</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" size="icon-lg">34</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" size="xs" isActive>Page 35</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" size="sm" isActive>Page 36</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" size="default" isActive>Page 37</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" size="lg" isActive>Page 38</a></li>
        </ul>
      </nav>

      <nav t0Pagination aria-label="Step sizes">
        <ul t0PaginationContent class="gap-2">
          <li t0PaginationItem>
            <a t0PaginationPrevious href="#" size="xs" text="Back" aria-label="Back one volume"></a>
          </li>
          <li t0PaginationItem>
            <a t0PaginationPrevious href="#" size="sm" text="Back" aria-label="Back one issue"></a>
          </li>
          <li t0PaginationItem>
            <a t0PaginationNext href="#" size="sm" text="Forward" aria-label="Forward one issue"></a>
          </li>
          <li t0PaginationItem>
            <a t0PaginationNext href="#" size="lg" text="Forward" aria-label="Forward one volume"></a>
          </li>
        </ul>
      </nav>

      <nav t0Pagination aria-label="With an indicator">
        <span t0PaginationIndicator></span>
        <ul t0PaginationContent>
          <li t0PaginationItem><a t0PaginationLink href="#">41</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#" isActive>42</a></li>
        </ul>
      </nav>

      <nav t0Pagination aria-label="With an indicator behind a disabled page">
        <span t0PaginationIndicator></span>
        <ul t0PaginationContent>
          <li t0PaginationItem><a t0PaginationLink href="#" isActive disabled>51</a></li>
          <li t0PaginationItem><a t0PaginationLink href="#">52</a></li>
        </ul>
      </nav>
    </div>
  `,
})
export class PaginationLab {}
