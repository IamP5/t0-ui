import { Directive, computed, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const alertVariants = cva('cn-alert group/alert relative w-full', {
  variants: {
    variant: {
      default: 'cn-alert-variant-default',
      destructive: 'cn-alert-variant-destructive',
    },
  },
  defaultVariants: { variant: 'default' },
});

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
      'cn-alert-title [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground',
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
      'cn-alert-description [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground',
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

  protected readonly classes = computed(() => override('cn-alert-action', this.userClass()));
}
