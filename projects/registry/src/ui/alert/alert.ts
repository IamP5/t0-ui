import { Directive, computed, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-lg border px-2.5 py-2 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-card text-card-foreground',
        destructive:
          'bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type AlertVariants = VariantProps<typeof alertVariants>;
export type AlertVariant = NonNullable<AlertVariants['variant']>;

@Directive({
  selector: '[t0Alert]',
  host: { 'data-slot': 'alert', role: 'alert', '[class]': 'classes()' },
})
export class Alert {
  readonly variant = input<AlertVariant>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(alertVariants({ variant: this.variant() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0AlertTitle]',
  host: { 'data-slot': 'alert-title', '[class]': 'classes()' },
})
export class AlertTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AlertDescription]',
  host: { 'data-slot': 'alert-description', '[class]': 'classes()' },
})
export class AlertDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AlertAction]',
  host: { 'data-slot': 'alert-action', '[class]': 'classes()' },
})
export class AlertAction {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('absolute top-2 right-2', this.userClass()));
}
