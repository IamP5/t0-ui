import {
  Component,
  Directive,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  type AfterContentChecked,
} from '@angular/core';
import {
  Field as FieldPrimitive,
  FieldControl as FieldControlPrimitive,
  FieldDescription as FieldDescriptionPrimitive,
  FieldError as FieldErrorPrimitive,
  FieldGroup as FieldGroupPrimitive,
  FieldLabel as FieldLabelPrimitive,
  FieldLegend as FieldLegendPrimitive,
  FieldSet as FieldSetPrimitive,
} from '@ui-sdk/angular/field';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { Separator } from '@/components/ui/separator/separator';
import { override } from '@/lib/utils';

export const fieldVariants = cva(
  'group/field flex w-full gap-2 data-invalid:text-destructive group-has-data-checked/field-label:data-invalid:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
  {
    variants: {
      orientation: {
        vertical: 'flex-col *:not-[[popover]]:w-full [&>.sr-only]:w-auto',
        horizontal:
          'flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
        responsive:
          'flex-col *:not-[[popover]]:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:not-[[popover]]:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
      },
    },
    defaultVariants: { orientation: 'vertical' },
  },
);

export type FieldVariants = VariantProps<typeof fieldVariants>;

@Directive({
  selector: '[t0Field]',
  exportAs: 't0Field',
  hostDirectives: [
    { directive: FieldPrimitive, inputs: ['name', 'disabled', 'invalid', 'debug'] },
  ],
  host: { '[class]': 'classes()', '[attr.data-orientation]': 'orientation()' },
})
export class Field {
  readonly orientation = input<NonNullable<FieldVariants['orientation']>>('vertical');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(fieldVariants({ orientation: this.orientation() }), this.userClass()),
  );
}

@Directive({
  selector: 'label[t0FieldLabel]',
  hostDirectives: [FieldLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class FieldLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'group/field-label peer/field-label flex w-fit items-center gap-2 text-sm leading-none font-medium select-none group-data-disabled/field:pointer-events-none group-data-disabled/field:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-[>[data-slot=field]]:not-has-[:disabled,[data-disabled]]:hover:bg-muted/50 has-[>[data-slot=field]]:has-[:focus-visible]:border-ring has-[>[data-slot=field]]:has-[:focus-visible]:ring-3 has-[>[data-slot=field]]:has-[:focus-visible]:ring-ring/50 *:data-[slot=field]:p-2.5 group-data-invalid/field:has-data-checked:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0FieldTitle]',
  host: { 'data-slot': 'field-label', '[class]': 'classes()' },
})
export class FieldTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex w-fit items-center gap-2 text-sm leading-snug font-medium group-data-disabled/field:opacity-50',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0FieldDescription]',
  hostDirectives: [FieldDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class FieldDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'text-left text-sm leading-normal font-normal text-muted-foreground group-has-data-[orientation=horizontal]/field:text-balance last:mt-0 nth-last-2:-mt-1 [[data-variant=legend]+&]:-mt-1.5 group-has-data-checked/field-label:text-[color:color-mix(in_oklab,var(--muted-foreground),var(--foreground)_20%)] [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0FieldError]',
  hostDirectives: [{ directive: FieldErrorPrimitive, inputs: ['match'] }],
  host: { '[class]': 'classes()' },
})
export class FieldError {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'text-sm font-normal text-destructive group-has-data-checked/field-label:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0FieldControl]',
  hostDirectives: [FieldControlPrimitive],
})
export class FieldControl {}

@Directive({
  selector: '[t0FieldContent]',
  host: { 'data-slot': 'field-content', '[class]': 'classes()' },
})
export class FieldContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('group/field-content flex flex-1 flex-col gap-0.5 leading-snug', this.userClass()),
  );
}

@Directive({
  selector: '[t0FieldGroup]',
  hostDirectives: [FieldGroupPrimitive],
  host: { '[class]': 'classes()' },
})
export class FieldGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'group/field-group @container/field-group flex w-full flex-col gap-5 *:data-[slot=field-group]:gap-4',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'fieldset[t0FieldSet]',
  hostDirectives: [{ directive: FieldSetPrimitive, inputs: ['disabled', 'debug'] }],
  host: { '[class]': 'classes()' },
})
export class FieldSet {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex flex-col gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'legend[t0FieldLegend]',
  hostDirectives: [FieldLegendPrimitive],
  host: { '[class]': 'classes()', '[attr.data-variant]': 'variant()' },
})
export class FieldLegend {
  readonly variant = input<'legend' | 'label'>('legend');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base',
      this.userClass(),
    ),
  );
}

const hasContent = (element: Element | null): boolean =>
  Array.from(element?.childNodes ?? []).some(
    (node) => node.nodeType === 1 || (node.nodeType === 3 && node.textContent?.trim() !== ''),
  );

@Component({
  selector: '[t0FieldSeparator]',
  imports: [Separator],
  host: {
    'data-slot': 'field-separator',
    '[attr.data-content]': 'content()',
    '[class]': 'classes()',
  },
  template: `
    <div t0Separator class="absolute inset-0 top-1/2"></div>
    <span data-slot="field-separator-content" [class]="contentClasses" [hidden]="!content()">
      <ng-content />
    </span>
  `,
})
export class FieldSeparator implements AfterContentChecked {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'relative -my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2',
      this.userClass(),
    ),
  );
  protected readonly contentClasses =
    'relative mx-auto block w-fit bg-background px-2 text-muted-foreground';
  protected readonly content = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // Angular cannot ask whether <ng-content> received anything, so read the projected nodes.
  ngAfterContentChecked(): void {
    this.content.set(hasContent(this.host.lastElementChild));
  }
}
