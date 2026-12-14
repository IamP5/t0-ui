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
import { cn, override } from '@/lib/utils';

export const codeBlockVariants = cva(
  'cn-code-block group/code-block relative flex w-full min-w-0 flex-col overflow-hidden',
  {
    variants: {
      variant: {
        default:
          'cn-code-block-variant-default',
        destructive: 'cn-code-block-variant-destructive',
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
      'cn-code-block-header flex min-w-0 shrink-0 items-center *:has-[>[data-slot=code-block-title]]:min-w-0',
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
      'cn-code-block-title min-w-0 truncate [&_svg]:pointer-events-none [&_svg]:inline-block [&_svg]:align-middle',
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
      'cn-code-block-actions ms-auto flex shrink-0 items-center [[data-slot=code-block]>&]:absolute [[data-slot=code-block]>&]:z-10 [[data-slot=code-block]>&]:opacity-0 [[data-slot=code-block]>&]:transition-opacity [[data-slot=code-block]>&]:group-focus-within/code-block:opacity-100 [[data-slot=code-block]>&]:group-hover/code-block:opacity-100 [[data-slot=code-block]>&]:pointer-coarse:opacity-100',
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
    <span class="motion-swap">
      <svg lucideCopy [attr.data-swap]="copied() ? 'out' : null" />
      <svg lucideCheck [attr.data-swap]="copied() ? null : 'out'" />
    </span>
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
    override(
      cn(buttonVariants({ variant: this.variant(), size: this.size() }), 'cn-code-block-copy-button'),
      this.userClass(),
    ),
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
  "cn-code-block-line relative block min-h-lh after:absolute after:top-0 after:select-none in-data-numbered:col-span-2 in-data-numbered:grid in-data-numbered:grid-cols-subgrid in-data-numbered:[counter-increment:line] in-data-numbered:before:content-[counter(line)] in-data-numbered:before:select-none in-data-numbered:supports-[content:counter(line)_/_'']:before:content-[counter(line)_/_'']",
  {
    variants: {
      variant: {
        default: '',
        added: 'cn-code-block-line-variant-added',
        removed: 'cn-code-block-line-variant-removed',
        highlighted: 'cn-code-block-line-variant-highlighted',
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
      'cn-code-block-content min-h-0 min-w-0 scroll-fade-x scrollbar-thin overflow-auto text-start font-mono outline-none data-wrap:scroll-fade-y data-wrap:wrap-break-word data-wrap:whitespace-pre-wrap',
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
      'cn-code-block-footer flex min-w-0 shrink-0 items-center',
      this.userClass(),
    ),
  );
}
