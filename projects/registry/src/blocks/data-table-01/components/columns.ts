import {
  columnFilteringFeature,
  columnOrderingFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
} from '@tanstack/angular-table';
import { STATUSES, type Order } from './data';

// What the table can do. TanStack Table ships only what is listed here.
export const features = tableFeatures({
  columnFilteringFeature,
  columnOrderingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, text: sortFn_text },
});

const column = createColumnHelper<typeof features, Order>();

// The template draws each cell by the id of its column. A column that cannot be hidden keeps its place
// at the start, and is not in the View menu.
export const columns = column.columns([
  column.display({ id: 'select', header: 'Select', enableHiding: false }),
  column.accessor('id', { header: 'Order', sortFn: 'alphanumeric', enableHiding: false }),
  column.accessor('customer', { header: 'Customer', sortFn: 'text' }),
  column.accessor('status', {
    header: 'Status',
    enableGlobalFilter: false,
    // In the order an order goes through them.
    sortFn: (a, b) => STATUSES.indexOf(a.original.status) - STATUSES.indexOf(b.original.status),
  }),
  column.accessor('placed', { header: 'Placed', sortFn: 'basic', sortDescFirst: true, enableGlobalFilter: false }),
  column.accessor('items', { header: 'Items', sortFn: 'basic', enableGlobalFilter: false }),
  column.accessor('total', { header: 'Total', sortFn: 'basic', enableGlobalFilter: false }),
]);
