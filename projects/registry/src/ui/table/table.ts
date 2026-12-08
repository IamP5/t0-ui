import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0TableContainer]',
  host: { 'data-slot': 'table-container', '[class]': 'classes()' },
})
export class TableContainer {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('relative w-full overflow-x-auto', this.userClass()));
}

@Directive({
  selector: 'table[t0Table]',
  host: { 'data-slot': 'table', '[class]': 'classes()' },
})
export class Table {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('w-full caption-bottom text-sm', this.userClass()));
}

@Directive({
  selector: 'thead[t0TableHeader]',
  host: { 'data-slot': 'table-header', '[class]': 'classes()' },
})
export class TableHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('[&_tr]:border-b', this.userClass()));
}

@Directive({
  selector: 'tbody[t0TableBody]',
  host: { 'data-slot': 'table-body', '[class]': 'classes()' },
})
export class TableBody {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('[&_tr:last-child]:border-0', this.userClass()));
}

@Directive({
  selector: 'tfoot[t0TableFooter]',
  host: { 'data-slot': 'table-footer', '[class]': 'classes()' },
})
export class TableFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('border-t bg-muted/50 font-medium [&>tr]:last:border-b-0', this.userClass()),
  );
}

@Directive({
  selector: 'tr[t0TableRow]',
  host: { 'data-slot': 'table-row', '[class]': 'classes()' },
})
export class TableRow {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'border-b transition-colors duration-motion-effects ease-motion-effects hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'th[t0TableHead]',
  host: { 'data-slot': 'table-head', '[class]': 'classes()' },
})
export class TableHead {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'h-10 px-2 text-start align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pe-0',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'td[t0TableCell]',
  host: { 'data-slot': 'table-cell', '[class]': 'classes()' },
})
export class TableCell {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pe-0', this.userClass()),
  );
}

@Directive({
  selector: 'caption[t0TableCaption]',
  host: { 'data-slot': 'table-caption', '[class]': 'classes()' },
})
export class TableCaption {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('mt-4 text-sm text-muted-foreground', this.userClass()));
}
