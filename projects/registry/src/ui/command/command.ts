import {
  Component,
  DestroyRef,
  Directive,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { LucideCheck, LucideSearch } from '@lucide/angular';
import {
  Command as CommandPrimitive,
  CommandEmpty as CommandEmptyPrimitive,
  CommandGroup as CommandGroupPrimitive,
  CommandGroupLabel as CommandGroupLabelPrimitive,
  CommandInput as CommandInputPrimitive,
  CommandItem as CommandItemPrimitive,
  CommandList as CommandListPrimitive,
  CommandSeparator as CommandSeparatorPrimitive,
  CommandShortcut as CommandShortcutPrimitive,
} from '@ui-sdk/angular/command';
import { Dialog as DialogPrimitive } from '@ui-sdk/angular/dialog';
import type { ClassValue } from 'clsx';
import {
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';
import { Highlight, HighlightIndicator, HighlightItem, provideHighlight } from '@/lib/highlight';
import { POPUP_CONTENT } from '@/lib/popup';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0Command]',
  exportAs: 't0Command',
  hostDirectives: [
    {
      directive: CommandPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'query',
        'defaultQuery',
        'pages',
        'defaultPages',
        'pendingAnnouncement',
        'items',
        'emptyItems',
        'filter',
        'autoHighlight',
        'loop',
        'status',
        'announcement',
        'controller',
        'debug',
      ],
      outputs: [
        'valueChange',
        'beforeValueChange',
        'queryChange',
        'beforeQueryChange',
        'pagesChange',
        'beforePagesChange',
        'action',
        'loadMore',
      ],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class Command {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CommandPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-command flex size-full flex-col overflow-hidden',
      this.userClass(),
    ),
  );
}

// The host is an element of its own, because a component cannot sit on <ng-container>. It holds
// the dialog root, and the content it renders shows in the top layer.
@Component({
  selector: '[t0CommandDialog]',
  exportAs: 't0CommandDialog',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => CommandDialog) }],
  imports: [DialogBackdrop, DialogContent, DialogDescription, DialogHeader, DialogTitle],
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
  host: { '[class]': 'hostClasses', '[attr.title]': 'null' },
  template: `
    <div t0DialogBackdrop></div>
    <div t0DialogContent [class]="classes()" [showCloseButton]="showCloseButton()">
      <div t0DialogHeader class="sr-only">
        <h2 t0DialogTitle>{{ title() }}</h2>
        <p t0DialogDescription>{{ description() }}</p>
      </div>
      <ng-content />
    </div>
  `,
})
export class CommandDialog {
  readonly title = input('Command Palette');
  readonly description = input('Search for a command to run...');
  readonly showCloseButton = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // The host only carries the dialog, so it takes no box of its own in the page's layout.
  protected readonly hostClasses = 'contents';
  private readonly content = viewChild(DialogContent);
  readonly state = computed(() => this.content()?.state() ?? { open: false });

  protected readonly classes = computed(() =>
    override('cn-command-dialog top-1/3 translate-y-0 overflow-hidden p-0', this.userClass()),
  );
}

// The host is the wrapper shadcn draws around the field. `class` goes to the field, as in shadcn.
@Component({
  selector: '[t0CommandInput]',
  exportAs: 't0CommandInput',
  imports: [CommandInputPrimitive, InputGroup, InputGroupAddon, LucideSearch],
  host: {
    'data-slot': 'command-input-wrapper',
    '[class]': 'wrapperClasses',
    '[attr.placeholder]': 'null',
    '[attr.aria-label]': 'null',
  },
  template: `
    <div t0InputGroup [class]="groupClasses">
      <input
        uiCommandInput
        [attr.aria-label]="ariaLabel() || placeholder() || 'Search'"
        [attr.placeholder]="placeholder() || null"
        [disabled]="disabled()"
        [class]="classes()"
      />
      <div t0InputGroupAddon>
        <svg lucideSearch class="cn-command-input-icon" />
      </div>
    </div>
  `,
})
export class CommandInput {
  readonly placeholder = input('');
  readonly ariaLabel = input('', { alias: 'aria-label' });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly wrapperClasses = 'cn-command-input-wrapper';
  protected readonly groupClasses =
    'cn-command-input-group';
  protected readonly classes = computed(() =>
    override(
      'cn-command-input outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CommandList]',
  exportAs: 't0CommandList',
  providers: [provideHighlight({ mode: 'state', stateSelector: '[data-highlighted]' })],
  hostDirectives: [CommandListPrimitive, Highlight],
  host: { '[class]': 'classes()' },
})
export class CommandList {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CommandListPrimitive).state;

  constructor() {
    const highlight = inject(Highlight);
    const moves = inject(CommandPrimitive).valueChange.subscribe(() => highlight.refresh());
    inject(DestroyRef).onDestroy(() => moves.unsubscribe());
  }

  protected readonly classes = computed(() =>
    override(
      'cn-command-list overflow-x-hidden overflow-y-auto data-highlight:relative data-highlight:isolate',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CommandEmpty]',
  exportAs: 't0CommandEmpty',
  hostDirectives: [CommandEmptyPrimitive],
  host: { '[class]': 'classes()' },
})
export class CommandEmpty {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CommandEmptyPrimitive).state;

  protected readonly classes = computed(() => override('cn-command-empty not-data-empty:py-0', this.userClass()));
}

@Component({
  selector: '[t0CommandGroup]',
  imports: [CommandGroupLabelPrimitive],
  hostDirectives: [CommandGroupPrimitive],
  host: { '[class]': 'classes()' },
  template: `
    @if (heading()) {
      <div uiCommandGroupLabel cmdk-group-heading>{{ heading() }}</div>
    }
    <ng-content />
  `,
})
export class CommandGroup {
  readonly heading = input('');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-command-group',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CommandSeparator]',
  hostDirectives: [CommandSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class CommandSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-command-separator', this.userClass()));
}

@Component({
  selector: '[t0CommandItem]',
  exportAs: 't0CommandItem',
  imports: [LucideCheck],
  hostDirectives: [
    {
      directive: CommandItemPrimitive,
      inputs: ['value', 'label', 'keywords', 'disabled', 'shortcut', 'page', 'index'],
      outputs: ['select'],
    },
    HighlightItem,
  ],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg
      lucideCheck
      class="ms-auto opacity-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-data-[checked=true]/command-item:opacity-100"
    />
  `,
})
export class CommandItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CommandItemPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-command-item cn-command-item-ui-sdk group/command-item data-highlight-target:bg-transparent! data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CommandShortcut]',
  exportAs: 't0CommandShortcut',
  hostDirectives: [{ directive: CommandShortcutPrimitive, inputs: ['shortcut'] }],
  host: { '[class]': 'classes()' },
})
export class CommandShortcut {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CommandShortcutPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-command-shortcut cn-command-shortcut-ui-sdk',
      this.userClass(),
    ),
  );
}

/**
 * The background of the highlighted command, as one element that glides from command to command. Write
 * it as the first child of a `t0CommandList`. Without it each command draws its own.
 */
@Directive({
  selector: '[t0CommandHighlight]',
  exportAs: 't0CommandHighlight',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'command-highlight', '[class]': 'classes()' },
})
export class CommandHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-command-highlight -z-10 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]',
      this.userClass(),
    ),
  );
}
