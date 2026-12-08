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

@Directive({
  selector: '[t0DialogBackdrop]',
  hostDirectives: [DialogBackdropPrimitive],
  host: { '[class]': 'classes()' },
})
export class DialogBackdrop {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'motion-effects fixed inset-0 bg-black/10 supports-backdrop-filter:backdrop-blur-xs data-starting-style:opacity-0 data-ending-style:opacity-0',
      this.userClass(),
    ),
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
    'absolute top-2 end-2',
  );
  protected readonly classes = computed(() =>
    override(
      'motion-presence motion-fade motion-zoom fixed top-1/2 start-1/2 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 outline-none sm:max-w-sm',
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

  protected readonly classes = computed(() => override('flex flex-col gap-2', this.userClass()));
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
      '-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end',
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
    override('font-heading text-base leading-none font-medium', this.userClass()),
  );
}

@Directive({
  selector: '[t0DialogDescription]',
  hostDirectives: [DialogDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class DialogDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
      this.userClass(),
    ),
  );
}
