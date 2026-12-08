import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from '@/components/ui/pagination/pagination';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'docs-pagination-icons-only-demo',
  imports: [
    Field,
    FieldLabel,
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationNext,
    PaginationPrevious,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <div class="flex items-center justify-between gap-4">
      <div t0Field orientation="horizontal" class="w-fit">
        <label t0FieldLabel>Rows per page</label>
        <ng-container t0Select defaultValue="25">
          <button t0SelectTrigger class="w-20">
            <span t0SelectValue></span>
          </button>
          <div t0SelectContent>
            <div t0SelectGroup>
              @for (rows of rowsPerPage; track rows) {
                <div t0SelectItem [value]="rows">{{ rows }}</div>
              }
            </div>
          </div>
        </ng-container>
      </div>
      <nav t0Pagination class="mx-0 w-auto">
        <ul t0PaginationContent>
          <li t0PaginationItem>
            <a t0PaginationPrevious href="#"></a>
          </li>
          <li t0PaginationItem>
            <a t0PaginationNext href="#"></a>
          </li>
        </ul>
      </nav>
    </div>
  `,
})
export class PaginationIconsOnlyDemo {
  protected readonly rowsPerPage = ['10', '25', '50', '100'];
}
