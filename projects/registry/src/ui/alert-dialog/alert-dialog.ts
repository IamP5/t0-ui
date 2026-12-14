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

// A question asked from inside a dialog or a sheet has the shade and the blur of that one already. A
// second layer would make the page darker and blur the one under it.
@Directive({
  selector: '[t0AlertDialogBackdrop]',
  hostDirectives: [AlertDialogBackdropPrimitive],
  host: { '[class]': 'classes()' },
})
export class AlertDialogBackdrop {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-alert-dialog-overlay fixed inset-0 isolate data-nested:opacity-0', this.userClass()),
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

  // While a dialog opened from inside this one is open, this one steps back as a Dialog does, once per
  // open layer. At level none and under reduced motion it keeps its size.
  protected readonly classes = computed(() =>
    override(
      'cn-alert-dialog-content group/alert-dialog-content fixed top-1/2 start-1/2 grid w-full -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 outline-none data-nested-open:scale-[calc(1-(1-var(--motion-scale-from))*var(--dialog-stack)*var(--motion-intensity)*var(--motion-movement))]',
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

  protected readonly classes = computed(() => override('cn-alert-dialog-header', this.userClass()));
}

@Directive({
  selector: '[t0AlertDialogFooter]',
  host: { 'data-slot': 'alert-dialog-footer', '[class]': 'classes()' },
})
export class AlertDialogFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-alert-dialog-footer flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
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

  protected readonly classes = computed(() => override('cn-alert-dialog-media', this.userClass()));
}

@Directive({
  selector: '[t0AlertDialogTitle]',
  hostDirectives: [AlertDialogTitlePrimitive],
  host: { '[class]': 'classes()' },
})
export class AlertDialogTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-alert-dialog-title font-heading', this.userClass()),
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
    override('cn-alert-dialog-description', this.userClass()),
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
