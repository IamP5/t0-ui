import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  input,
  linkedSignal,
  numberAttribute,
  viewChild,
} from '@angular/core';
import {
  LucideCircleCheck,
  LucideInfo,
  LucideLoaderCircle,
  LucideOctagonX,
  LucideTriangleExclamationPoint,
  LucideX,
} from '@lucide/angular';
import {
  Toast as ToastPrimitive,
  ToastAction as ToastActionPrimitive,
  ToastClose as ToastClosePrimitive,
  ToastDescription as ToastDescriptionPrimitive,
  ToastRegion as ToastRegionPrimitive,
  ToastTitle as ToastTitlePrimitive,
  type ToastRegionOptions,
} from '@ui-sdk/angular/toast';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';

export { createToaster, toast } from '@ui-sdk/angular/toast';

// An input that is not set stays `undefined`, so the ui-sdk input keeps its own default.
const optionalBoolean = (value: unknown) => (value === undefined ? undefined : booleanAttribute(value));
const optionalNumber = (value: unknown) => (value === undefined ? undefined : numberAttribute(value));

// Trade-off: the ui-sdk region is a component, which Angular cannot compose as a host directive.
// It renders inside this part, and a toast is written in an `<ng-template let-toast>` that is
// rendered once per toast inside it, because projected content would not find the region
// through injection.
@Component({
  selector: '[t0ToastRegion]',
  exportAs: 't0ToastRegion',
  imports: [NgTemplateOutlet, ToastRegionPrimitive],
  host: { '[attr.align]': 'null', '[class]': 'hostClasses' },
  template: `
    <section
      uiToastRegion
      [class]="classes()"
      [aria-label]="ariaLabel()"
      [toaster]="toaster()"
      [side]="side()"
      [align]="align()"
      [maxVisible]="maxVisible()"
      [expanded]="expanded()"
      [shortcut]="shortcut()"
      [pendingAnnouncement]="pendingAnnouncement()"
      [debug]="debug()"
      [container]="container()"
    >
      @if (template(); as toastTemplate) {
        @for (item of state().toasts; track item.toast.id) {
          <ng-container
            [ngTemplateOutlet]="toastTemplate"
            [ngTemplateOutletContext]="{ $implicit: item.toast }"
            [ngTemplateOutletInjector]="regionInjector()"
          />
        }
      }
    </section>
  `,
})
export class ToastRegion {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly toaster = input<ToastRegionOptions['toaster']>();
  readonly side = input<ToastRegionOptions['side']>();
  readonly align = input<ToastRegionOptions['align']>();
  readonly maxVisible = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly expanded = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly shortcut = input<ToastRegionOptions['shortcut']>();
  readonly pendingAnnouncement = input<string | undefined>();
  readonly debug = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly container = input<Element | DocumentFragment | null | undefined>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly primitive = viewChild.required(ToastRegionPrimitive);
  readonly state = computed(() => this.primitive().state());
  // A toast is rendered with the injector of the ui-sdk region, so its parts find it.
  protected readonly regionInjector = viewChild.required(ToastRegionPrimitive, { read: Injector });
  protected readonly template = contentChild(TemplateRef);

  // The ui-sdk region one element below draws the box, so this part draws none.
  protected readonly hostClasses = 'contents';
  protected readonly classes = computed(() =>
    override(
      'pointer-events-none fixed inset-x-4 top-auto bottom-4 z-50 m-0 mx-auto w-auto max-w-sm overflow-visible border-0 bg-transparent p-0 outline-none sm:end-4 sm:start-auto sm:mx-0 sm:w-full',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0Toast]',
  exportAs: 't0Toast',
  hostDirectives: [{ directive: ToastPrimitive, inputs: ['uiToast: t0Toast'] }],
  host: { '[class]': 'classes()' },
})
export class Toast {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-toast group/toast pointer-events-auto absolute end-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom border bg-popover text-popover-foreground shadow-lg will-change-transform outline-none select-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        '[--gap:0.75rem] [--height:var(--toast-front-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset,0px)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-y,0px))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))] [--pace:calc(var(--motion-speed)*var(--motion-movement))]',
        'h-(--height) [transform:translateX(var(--toast-swipe-x,0px))_translateY(calc(var(--toast-swipe-y,0px)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_calc(var(--motion-duration-spatial)*var(--pace))_var(--motion-ease-spatial),opacity_calc(var(--motion-duration-effects)*var(--motion-speed))_var(--motion-ease-effects),height_calc(var(--motion-duration-morph)*var(--pace))_var(--motion-ease-morph)] data-swiping:transition-none',
        "after:absolute after:top-full after:start-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        'data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-x,0px))_translateY(var(--offset-y))]',
        // Under reduced motion `--motion-movement` is 0, so the toast fades in its place. The fade also keeps a
        // swiped toast on the page: ui-sdk waits for a transition, and the one of `transform` starts again when
        // `data-swipe-direction` arrives.
        'data-starting-style:opacity-0 data-ending-style:opacity-0',
        // A toast that leaves gives its place in the stack to the next one, which would then cover it.
        'data-ending-style:z-[1001]',
        // The region counts no toast that enters or leaves, so its front height is 0 for the only one.
        'data-starting-style:[--height:var(--toast-height)] data-front:data-ending-style:[--height:var(--toast-height)]',
        '[&[data-ending-style]:not([data-swipe-direction])]:[transition:transform_calc(var(--motion-duration-exit)*var(--pace))_var(--motion-ease-exit),opacity_calc(var(--motion-duration-exit)*var(--motion-speed))_var(--motion-ease-exit)]',
        'data-starting-style:[transform:translateY(calc(150%*var(--motion-movement)))]',
        '[&[data-ending-style]:not([data-swipe-direction])]:[transform:translateY(calc(150%*var(--motion-movement)))]',
        'data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-y,0px)+150%*var(--motion-movement)))]',
        'data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-x,0px)-150%*var(--motion-movement)))_translateY(var(--offset-y))]',
        'data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-x,0px)+150%*var(--motion-movement)))_translateY(var(--offset-y))]',
        'data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-y,0px)-150%*var(--motion-movement)))]',
        'data-expanded:data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-y,0px)+150%*var(--motion-movement)))]',
        'data-expanded:data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-x,0px)-150%*var(--motion-movement)))_translateY(var(--offset-y))]',
        'data-expanded:data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-x,0px)+150%*var(--motion-movement)))_translateY(var(--offset-y))]',
        'data-expanded:data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-y,0px)-150%*var(--motion-movement)))]',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ToastContent]',
  host: { 'data-slot': 'toast-content', '[class]': 'classes()' },
})
export class ToastContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex h-full items-center gap-3 overflow-hidden p-4 transition-opacity duration-motion-slow ease-motion-decelerate group-not-data-front/toast:opacity-0 group-data-expanded/toast:opacity-100',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ToastTitle]',
  hostDirectives: [ToastTitlePrimitive],
  host: { '[class]': 'classes()' },
})
export class ToastTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('text-sm font-medium', this.userClass()));
}

@Directive({
  selector: '[t0ToastDescription]',
  hostDirectives: [ToastDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class ToastDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('text-sm text-muted-foreground', this.userClass()));
}

@Directive({
  selector: '[t0ToastAction]',
  exportAs: 't0ToastAction',
  hostDirectives: [{ directive: ToastActionPrimitive, inputs: ['dismiss'], outputs: ['action'] }],
  host: { '[class]': 'classes()', '[attr.data-variant]': 'variant()', '[attr.data-size]': 'size()' },
})
export class ToastAction {
  readonly variant = input<ButtonVariant>('outline');
  readonly size = input<ButtonSize>('sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn(buttonVariants({ variant: this.variant(), size: this.size() }), 'shrink-0'), this.userClass()),
  );
}

@Component({
  selector: '[t0ToastClose]',
  exportAs: 't0ToastClose',
  imports: [LucideX],
  hostDirectives: [{ directive: ToastClosePrimitive, outputs: ['action'] }],
  host: {
    'aria-label': 'Close toast',
    'data-variant': 'ghost',
    'data-size': 'icon-sm',
    '[class]': 'classes()',
  },
  template: `<ng-content><svg lucideX /></ng-content>`,
})
export class ToastClose {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
        "relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:text-foreground",
      ),
      this.userClass(),
    ),
  );
}

// The icon of a toast's type. It draws nothing for a type it does not know. A toast that was loading
// keeps its loader, which `motion-swap` fades out as the icon of the result fades in.
@Component({
  selector: '[t0ToastIcon]',
  imports: [LucideCircleCheck, LucideInfo, LucideLoaderCircle, LucideOctagonX, LucideTriangleExclamationPoint],
  host: { 'data-slot': 'toast-icon', '[class]': 'classes()' },
  template: `
    @if (loaded()) {
      <svg lucideLoaderCircle class="motion-spin" [attr.data-swap]="type() === 'loading' ? null : 'out'" />
    }
    @switch (type()) {
      @case ('success') {
        <svg lucideCircleCheck class="motion-pop" />
      }
      @case ('info') {
        <svg lucideInfo />
      }
      @case ('warning') {
        <svg lucideTriangleExclamationPoint />
      }
      @case ('error') {
        <svg lucideOctagonX [class]="errorIconClasses" />
      }
    }
  `,
})
export class ToastIcon {
  readonly type = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly loaded = linkedSignal<string | undefined, boolean>({
    source: this.type,
    computation: (type, previous) => type === 'loading' || previous?.value === true,
  });

  protected readonly classes = computed(() =>
    override("motion-swap shrink-0 *:starting:opacity-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4", this.userClass()),
  );
  protected readonly errorIconClasses = 'text-destructive';
}

// The region with the toast every app starts from: an icon for its type, the title and the
// description, the action and a close button.
@Component({
  selector: '[t0Toaster]',
  exportAs: 't0Toaster',
  imports: [Toast, ToastAction, ToastClose, ToastContent, ToastDescription, ToastIcon, ToastRegion, ToastTitle],
  host: { '[attr.align]': 'null', '[class]': 'hostClasses' },
  template: `
    <ng-content />
    <div
      t0ToastRegion
      [class]="userClass()"
      [aria-label]="ariaLabel()"
      [toaster]="toaster()"
      [side]="side()"
      [align]="align()"
      [maxVisible]="maxVisible()"
      [expanded]="expanded()"
      [shortcut]="shortcut()"
      [pendingAnnouncement]="pendingAnnouncement()"
      [debug]="debug()"
      [container]="container()"
    >
      <ng-template let-toast>
        <li [t0Toast]="toast">
          <div t0ToastContent>
            @if (toast.type && toast.type !== 'default') {
              <span t0ToastIcon [type]="toast.type"></span>
            }
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <div t0ToastTitle></div>
              <div t0ToastDescription></div>
            </div>
            @if (toast.action) {
              <button t0ToastAction></button>
            }
            <button t0ToastClose></button>
          </div>
        </li>
      </ng-template>
    </div>
  `,
})
export class Toaster {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly toaster = input<ToastRegionOptions['toaster']>();
  readonly side = input<ToastRegionOptions['side']>();
  readonly align = input<ToastRegionOptions['align']>();
  readonly maxVisible = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly expanded = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly shortcut = input<ToastRegionOptions['shortcut']>();
  readonly pendingAnnouncement = input<string | undefined>();
  readonly debug = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly container = input<Element | DocumentFragment | null | undefined>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly region = viewChild.required(ToastRegion);
  readonly state = computed(() => this.region().state());

  // The region draws the box, and what the app wraps keeps its own layout.
  protected readonly hostClasses = 'contents';
}
