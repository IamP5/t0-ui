import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import {
  AlertDialog as AlertDialogPrimitive,
  AlertDialogBackdrop as AlertDialogBackdropPrimitive,
  AlertDialogClose as AlertDialogClosePrimitive,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription as AlertDialogDescriptionPrimitive,
  AlertDialogTitle as AlertDialogTitlePrimitive,
  AlertDialogTrigger as AlertDialogTriggerPrimitive,
} from '@ui-sdk/angular/alert-dialog';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import type { ClassValue } from 'clsx';
import { BUTTON_DEFAULT_VARIANT, ButtonStyle } from '@/components/ui/button/button';
import { POPUP_CONTENT } from '@/lib/popup';
import { override } from '@/lib/utils';

export type AlertDialogSize = 'default' | 'sm';

@Directive({
  selector: '[t0AlertDialog]',
  hostDirectives: [
    {
      directive: AlertDialogPrimitive,
      inputs: [
        'open',
        'defaultOpen',
        'dismissible',
        'persistentElements',
        'pendingAnnouncement',
        'controller',
        'container',
        'debug',
      ],
      outputs: [
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'payloadChange',
        'beforePayloadChange',
        'dismissAttempt',
      ],
    },
  ],
})
export class AlertDialog {}

@Directive({
  selector: '[t0AlertDialogTrigger]',
  hostDirectives: [
    {
      directive: AlertDialogTriggerPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class AlertDialogTrigger {}

@Directive({
  selector: '[t0AlertDialogBackdrop]',
  hostDirectives: [AlertDialogBackdropPrimitive],
  host: { '[class]': 'classes()' },
})
export class AlertDialogBackdrop {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'motion-effects fixed inset-0 isolate bg-black/10 supports-backdrop-filter:backdrop-blur-xs data-starting-style:opacity-0 data-ending-style:opacity-0',
      this.userClass(),
    ),
  );
}

// Trade-off: this is ui-sdk's non-`*` form, so closed content stays in the page, hidden, like
// `keepMounted`. On the `*` form the host is an <ng-template>, which a class binding can't style.
@Directive({
  selector: '[t0AlertDialogContent]',
  exportAs: 't0AlertDialogContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => AlertDialogContent) }],
  hostDirectives: [
    {
      directive: AlertDialogContentPrimitive,
      inputs: ['initialFocus', 'finalFocus', 'keepMounted', 'inline', 'container'],
    },
  ],
  host: { '[attr.data-size]': 'size()', '[class]': 'classes()' },
})
export class AlertDialogContent {
  readonly size = input<AlertDialogSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(AlertDialogContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'group/alert-dialog-content motion-presence motion-fade motion-zoom fixed top-1/2 start-1/2 grid w-full -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-popover-foreground ring-1 ring-foreground/10 outline-none data-[size=default]:max-w-xs data-[size=default]:sm:max-w-sm data-[size=sm]:max-w-xs',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AlertDialogHeader]',
  host: { 'data-slot': 'alert-dialog-header', '[class]': 'classes()' },
})
export class AlertDialogHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-4 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-start sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AlertDialogFooter]',
  host: { 'data-slot': 'alert-dialog-footer', '[class]': 'classes()' },
})
export class AlertDialogFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      '-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AlertDialogMedia]',
  host: { 'data-slot': 'alert-dialog-media', '[class]': 'classes()' },
})
export class AlertDialogMedia {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      "mb-2 inline-flex size-10 items-center justify-center rounded-md bg-muted sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-6",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AlertDialogTitle]',
  hostDirectives: [AlertDialogTitlePrimitive],
  host: { '[class]': 'classes()' },
})
export class AlertDialogTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'font-heading text-base font-medium sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AlertDialogDescription]',
  hostDirectives: [AlertDialogDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class AlertDialogDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'text-sm text-balance text-muted-foreground md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
      this.userClass(),
    ),
  );
}

// An answer. It closes the dialog and reports its `value`: `value="confirm"` is the agreeing one.
@Directive({
  selector: '[t0AlertDialogClose]',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'outline' }],
  hostDirectives: [
    { directive: AlertDialogClosePrimitive, inputs: ['value'], outputs: ['action'] },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class AlertDialogClose {}

// A button that leaves the dialog open, as in shadcn/ui, for an app that closes it from code.
@Directive({
  selector: 'button[t0AlertDialogAction], a[t0AlertDialogAction]',
  exportAs: 't0AlertDialogAction',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'default' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class AlertDialogAction {
  readonly state = inject(ButtonPrimitive).state;
}
