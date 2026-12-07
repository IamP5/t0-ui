import {
  Component,
  Directive,
  ElementRef,
  afterEveryRender,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  booleanAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { LucideCheck, LucideCopy } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { announce } from '@ui-sdk/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';

export const codeBlockVariants = cva(
  'group/code-block relative flex w-full min-w-0 flex-col overflow-hidden rounded-lg text-sm data-[size=sm]:text-xs has-[>[data-slot=code-block-content]:focus-visible]:ring-3 has-[>[data-slot=code-block-content]:focus-visible]:ring-ring/50',
  {
    variants: {
      variant: {
        default:
          'border border-input text-foreground dark:bg-input/30 has-[>[data-slot=code-block-content]:focus-visible]:border-ring',
        destructive: 'border border-destructive/30 text-destructive dark:border-destructive/40',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export type CodeBlockVariant = NonNullable<VariantProps<typeof codeBlockVariants>['variant']>;
export type CodeBlockSize = 'default' | 'sm';

@Directive({
  selector: '[t0CodeBlock]',
  host: {
    'data-slot': 'code-block',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
})
export class CodeBlock {
  readonly variant = input<CodeBlockVariant>('default');
  readonly size = input<CodeBlockSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override(codeBlockVariants({ variant: this.variant() }), this.userClass()));
}

@Directive({
  selector: '[t0CodeBlockHeader]',
  host: { 'data-slot': 'code-block-header', '[class]': 'classes()' },
})
export class CodeBlockHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex min-w-0 shrink-0 items-center gap-2 px-3 pt-3 text-muted-foreground group-data-[size=sm]/code-block:px-2.5 group-data-[size=sm]/code-block:pt-2.5 group-data-[variant=destructive]/code-block:text-destructive *:has-[>[data-slot=code-block-title]]:min-w-0',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CodeBlockTitle]',
  host: { 'data-slot': 'code-block-title', '[class]': 'classes()' },
})
export class CodeBlockTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      "min-w-0 truncate font-sans text-sm font-medium text-foreground group-data-[size=sm]/code-block:text-xs group-data-[variant=destructive]/code-block:text-destructive *:[svg]:me-1.5 [&_svg]:pointer-events-none [&_svg]:inline-block [&_svg]:align-middle [&_svg:not([class*='size-'])]:size-3.5",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CodeBlockActions]',
  host: { 'data-slot': 'code-block-actions', '[class]': 'classes()' },
})
export class CodeBlockActions {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      '-my-1 ms-auto -me-1.5 flex shrink-0 items-center gap-1 [[data-slot=code-block]>&]:absolute [[data-slot=code-block]>&]:end-2 [[data-slot=code-block]>&]:top-2 [[data-slot=code-block]>&]:z-10 [[data-slot=code-block]>&]:m-0 [[data-slot=code-block]>&]:opacity-0 [[data-slot=code-block]>&]:transition-opacity group-data-[size=sm]/code-block:[[data-slot=code-block]>&]:end-1.5 group-data-[size=sm]/code-block:[[data-slot=code-block]>&]:top-1.5 [[data-slot=code-block]>&]:group-focus-within/code-block:opacity-100 [[data-slot=code-block]>&]:group-hover/code-block:opacity-100 [[data-slot=code-block]>&]:pointer-coarse:opacity-100 [[data-slot=code-block]>&]:*:[button]:bg-background [[data-slot=code-block]>&]:*:[button]:ring-1 [[data-slot=code-block]>&]:*:[button]:ring-foreground/10',
      this.userClass(),
    ),
  );
}

const COPIED_MS = 2000;

@Component({
  selector: 'button[t0CodeBlockCopyButton]',
  exportAs: 't0CodeBlockCopyButton',
  imports: [LucideCheck, LucideCopy],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    '[attr.data-copied]': 'copied() ? "" : null',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.aria-label]': 'label() ?? (copied() ? "Copied" : "Copy")',
    '[class]': 'classes()',
  },
  template: `
    @if (copied()) {
      <svg lucideCheck />
    } @else {
      <svg lucideCopy />
    }
  `,
})
export class CodeBlockCopyButton {
  readonly value = input.required<string>();
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<ButtonSize>('icon-xs');
  /** A name of your own, for a page with more than one copy button. Without it the name is Copy, then Copied. */
  readonly label = input<string>(undefined, { alias: 'aria-label' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly copied = signal(false);

  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );

  constructor() {
    inject(ButtonPrimitive).action.subscribe(() => {
      navigator.clipboard
        ?.writeText(this.value())
        .then(() => {
          this.copied.set(true);
          announce('Copied');
        })
        .catch(() => {});
    });

    effect((onCleanup) => {
      if (!this.copied()) return;
      const timeout = setTimeout(() => this.copied.set(false), COPIED_MS);
      onCleanup(() => clearTimeout(timeout));
    });
  }
}

export const codeBlockLineVariants = cva(
  "relative -mx-3 block min-h-lh px-3 group-data-[size=sm]/code-block:-mx-2.5 group-data-[size=sm]/code-block:px-2.5 before:min-w-6 before:text-end before:text-muted-foreground after:absolute after:start-1 after:top-0 after:text-muted-foreground after:select-none in-data-numbered:col-span-2 in-data-numbered:grid in-data-numbered:grid-cols-subgrid in-data-numbered:gap-x-3 in-data-numbered:[counter-increment:line] in-data-numbered:before:content-[counter(line)] in-data-numbered:before:select-none in-data-numbered:supports-[content:counter(line)_/_'']:before:content-[counter(line)_/_'']",
  {
    variants: {
      variant: {
        default: '',
        added: "bg-muted after:content-['+']",
        removed: "bg-destructive/10 after:text-destructive after:content-['−']",
        highlighted: 'bg-muted',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export type CodeBlockLineVariant = NonNullable<VariantProps<typeof codeBlockLineVariants>['variant']>;

@Component({
  selector: 'span[t0CodeBlockLine]',
  host: {
    'data-slot': 'code-block-line',
    '[attr.data-variant]': 'variant()',
    '[class]': 'classes()',
  },
  template: `<span #content data-slot="code-block-line-content" class="min-w-0"><ng-content />{{ empty() ? '\\n' : '' }}</span>`,
})
export class CodeBlockLine {
  readonly variant = input<CodeBlockLineVariant>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  protected readonly empty = signal(false);

  protected readonly classes = computed(() => override(codeBlockLineVariants({ variant: this.variant() }), this.userClass()));

  constructor() {
    // An empty line holds a newline so copying a selection keeps blank lines. The last node is
    // the newline's own text, and Angular leaves a comment where a block renders nothing.
    afterEveryRender(() => {
      const projected = [...this.content().nativeElement.childNodes].slice(0, -1);
      this.empty.set(projected.every((node) => node.nodeType === Node.COMMENT_NODE || node.textContent === ''));
    });
  }
}

@Component({
  selector: 'pre[t0CodeBlockContent]',
  imports: [CodeBlockLine],
  host: {
    'data-slot': 'code-block-content',
    '[attr.data-wrap]': 'wrap() ? "" : null',
    '[attr.data-numbered]': 'lineNumbers() ? "" : null',
    dir: 'ltr',
    tabindex: '0',
    role: 'group',
    '[style.counter-reset]': '"line " + (startLine() - 1)',
    '[class]': 'classes()',
  },
  template: `<code data-slot="code-block-code" class="grid min-h-lh min-w-max content-start in-data-numbered:grid-cols-[auto_1fr] in-data-wrap:min-w-0">@if (lines(); as lines) {@for (line of lines; track $index) {<span t0CodeBlockLine>{{ line }}</span>}} @else {{{ code() }}<ng-content />}</code>`,
})
export class CodeBlockContent {
  /** The code as text, in place of content. With `lineNumbers` each of its lines becomes a `t0CodeBlockLine`. */
  readonly code = input<string>();
  readonly wrap = input(false, { transform: booleanAttribute });
  readonly lineNumbers = input(false, { transform: booleanAttribute });
  readonly startLine = input(1, { transform: numberAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly lines = computed(() => {
    const code = this.code();
    return this.lineNumbers() && code !== undefined ? code.replace(/\n$/, '').split('\n') : null;
  });

  protected readonly classes = computed(() =>
    override(
      'min-h-0 min-w-0 scroll-fade-x scrollbar-thin overflow-auto px-3 py-3 text-start font-mono leading-relaxed outline-none group-has-data-[slot=code-block-footer]/code-block:pb-2 group-has-data-[slot=code-block-header]/code-block:pt-2 group-data-[size=sm]/code-block:px-2.5 group-data-[size=sm]/code-block:py-2.5 group-data-[size=sm]/code-block:group-has-data-[slot=code-block-header]/code-block:pt-1.5 data-wrap:scroll-fade-y data-wrap:wrap-break-word data-wrap:whitespace-pre-wrap',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CodeBlockFooter]',
  host: { 'data-slot': 'code-block-footer', '[class]': 'classes()' },
})
export class CodeBlockFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex min-w-0 shrink-0 items-center gap-2 px-3 pb-3 text-muted-foreground group-data-[size=sm]/code-block:px-2.5 group-data-[size=sm]/code-block:pb-2.5',
      this.userClass(),
    ),
  );
}
