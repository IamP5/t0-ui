import {
  Component,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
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
import { cn, override } from '@/lib/utils';

export const fieldVariants = cva(
  'cn-field group/field flex w-full data-shake:[&>:not([data-slot^=field-],:has([data-slot=field-label])),&>[data-slot=field-control]]:motion-shake group-has-data-checked/field-label:data-invalid:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
  {
    variants: {
      orientation: {
        vertical: 'flex-col *:not-[:where([popover])]:w-full [&>.sr-only]:w-auto',
        horizontal:
          'flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
        responsive:
          'flex-col *:not-[:where([popover])]:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:not-[:where([popover])]:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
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
  host: {
    '[class]': 'classes()',
    '[attr.data-orientation]': 'orientation()',
    '(animationend)': 'endShake($event)',
  },
})
export class Field {
  readonly orientation = input<NonNullable<FieldVariants['orientation']>>('vertical');
  /** Shakes the control once each time it changes to `true` or to another number than 0. */
  readonly shake = input<boolean | number>(false);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(fieldVariants({ orientation: this.orientation() }), this.userClass()),
  );

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Whether the field has been on the page. An error added to it after that enters. */
  drawn = false;

  constructor() {
    afterNextRender(() => (this.drawn = true));
    let last: boolean | number | undefined;
    effect(() => {
      const shake = this.shake();
      const first = last === undefined;
      last = shake;
      if (first || !shake) return;
      // Reading the layout in between starts a shake again that is still running.
      this.#host.removeAttribute('data-shake');
      void this.#host.offsetWidth;
      this.#host.setAttribute('data-shake', '');
    });
  }

  protected endShake(event: AnimationEvent): void {
    if (event.animationName === 'motion-shake') this.#host.removeAttribute('data-shake');
  }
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
      cn(
        'cn-label flex items-center select-none group-data-disabled/field:pointer-events-none peer-disabled:cursor-not-allowed',
        'cn-field-label group/field-label peer/field-label flex w-fit has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col group-data-invalid/field:has-data-checked:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
      ),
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
      'cn-field-title flex w-fit items-center',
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
      'cn-field-description leading-normal font-normal group-has-data-[orientation=horizontal]/field:text-balance last:mt-0 nth-last-2:-mt-1 group-has-data-checked/field-label:text-[color:color-mix(in_oklab,var(--muted-foreground),var(--foreground)_20%)] [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0FieldError]',
  hostDirectives: [{ directive: FieldErrorPrimitive, inputs: ['match'] }],
  host: { '[class]': 'classes()', '[attr.data-enter]': "enters() ? '' : null" },
})
export class FieldError {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-field-error font-normal motion-fade motion-slide motion-slide-from-top [--motion-slide-distance:var(--motion-distance-sm)] data-enter:motion-enter group-has-data-checked/field-label:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
      this.userClass(),
    ),
  );

  // An error that is there when the page loads does not move. One that shows later does.
  protected readonly enters = signal(inject(Field, { optional: true })?.drawn ?? false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const { state } = inject(FieldErrorPrimitive);
    afterRenderEffect(() => {
      state?.();
      if (host.hidden) this.enters.set(true);
    });
  }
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
    override('cn-field-content group/field-content flex flex-1 flex-col leading-snug', this.userClass()),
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
      'cn-field-group group/field-group @container/field-group flex w-full flex-col',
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
      'cn-field-set flex flex-col',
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
      'cn-field-legend',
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
      'cn-field-separator relative',
      this.userClass(),
    ),
  );
  protected readonly contentClasses =
    'cn-field-separator-content relative mx-auto block w-fit bg-background';
  protected readonly content = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // Angular cannot ask whether <ng-content> received anything, so read the projected nodes.
  ngAfterContentChecked(): void {
    this.content.set(hasContent(this.host.lastElementChild));
  }
}
