import {
  Component,
  Directive,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { LucideX } from '@lucide/angular';
import {
  Dialog as DialogPrimitive,
  DialogBackdrop as DialogBackdropPrimitive,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger as DialogTriggerPrimitive,
} from '@ui-sdk/angular/dialog';
import type { ClassValue } from 'clsx';
import { ButtonStyle, buttonVariants } from '@/components/ui/button/button';
import { POPUP_CONTENT } from '@/lib/popup';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: '[t0Dialog]',
  hostDirectives: [
    {
      directive: DialogPrimitive,
      inputs: [
        'open',
        'defaultOpen',
        'modal',
        'closeOnOutsidePress',
        'dismissible',
        'persistentElements',
        'pendingAnnouncement',
        'presentation',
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
export class Dialog {}

@Directive({
  selector: '[t0DialogTrigger]',
  hostDirectives: [
    {
      directive: DialogTriggerPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class DialogTrigger {}

@Directive({
  selector: '[t0DialogClose]',
  hostDirectives: [
    { directive: DialogClosePrimitive, inputs: ['value'], outputs: ['action'] },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class DialogClose {}

// A dialog opened from inside another one has the shade and the blur of that one already. A second layer
// would make the page darker with each dialog and blur the one under it.
@Directive({
  selector: '[t0DialogBackdrop]',
  hostDirectives: [DialogBackdropPrimitive],
  host: { '[class]': 'classes()' },
})
export class DialogBackdrop {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-dialog-overlay fixed inset-0 data-nested:opacity-0', this.userClass()),
  );
}

// Trade-off: this is ui-sdk's non-`*` form, so closed content stays in the page, hidden, like
// `keepMounted`. On the `*` form the host is an <ng-template>, which a class binding can't style.
@Component({
  selector: '[t0DialogContent]',
  exportAs: 't0DialogContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => DialogContent) }],
  imports: [DialogClosePrimitive, LucideX],
  hostDirectives: [
    {
      directive: DialogContentPrimitive,
      inputs: ['initialFocus', 'finalFocus', 'keepMounted', 'inline', 'container'],
    },
  ],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    @if (showCloseButton()) {
      <button uiDialogClose [class]="closeClasses">
        <svg lucideX />
        <span class="sr-only">{{ closeLabel() }}</span>
      </button>
    }
  `,
})
export class DialogContent {
  readonly showCloseButton = input(true, { transform: booleanAttribute });
  readonly closeLabel = input('Close');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DialogContentPrimitive).state;

  protected readonly closeClasses = cn(
    buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
    'cn-dialog-close',
  );
  // While a dialog opened from inside this one is open, this one steps back by the size a popup comes
  // in from, once per open layer. At level none and under reduced motion it keeps its size.
  protected readonly classes = computed(() =>
    override(
      'cn-dialog-content fixed top-1/2 start-1/2 w-full -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 outline-none data-nested-open:scale-[calc(1-(1-var(--motion-scale-from))*var(--dialog-stack)*var(--motion-intensity)*var(--motion-movement))]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0DialogHeader]',
  host: { 'data-slot': 'dialog-header', '[class]': 'classes()' },
})
export class DialogHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-dialog-header flex flex-col', this.userClass()),
  );
}

@Component({
  selector: '[t0DialogFooter]',
  imports: [DialogClosePrimitive],
  host: { 'data-slot': 'dialog-footer', '[class]': 'classes()' },
  template: `
    <ng-content />
    @if (showCloseButton()) {
      <button uiDialogClose [class]="closeClasses">Close</button>
    }
  `,
})
export class DialogFooter {
  readonly showCloseButton = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly closeClasses = buttonVariants({ variant: 'outline' });

  protected readonly classes = computed(() =>
    override(
      'cn-dialog-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0DialogTitle]',
  hostDirectives: [DialogTitlePrimitive],
  host: { '[class]': 'classes()' },
})
export class DialogTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-dialog-title font-heading', this.userClass()),
  );
}

@Directive({
  selector: '[t0DialogDescription]',
  hostDirectives: [DialogDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class DialogDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-dialog-description', this.userClass()));
}
