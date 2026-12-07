import {
  Component,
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
import { POPUP_CONTENT } from '@/lib/popup';
import { cn } from '@/lib/utils';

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
    cn(
      'flex size-full flex-col overflow-hidden rounded-xl! bg-popover p-1 text-popover-foreground',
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
    cn('top-1/3 translate-y-0 overflow-hidden rounded-xl! p-0', this.userClass()),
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
        <svg lucideSearch class="size-4 shrink-0 opacity-50" />
      </div>
    </div>
  `,
})
export class CommandInput {
  readonly placeholder = input('');
  readonly ariaLabel = input('', { alias: 'aria-label' });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly wrapperClasses = 'p-1 pb-0';
  protected readonly groupClasses =
    'h-8! rounded-lg! border-input/30 bg-input/30 shadow-none! *:data-[slot=input-group-addon]:pl-2!';
  protected readonly classes = computed(() =>
    cn(
      'w-full text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CommandList]',
  exportAs: 't0CommandList',
  hostDirectives: [CommandListPrimitive],
  host: { '[class]': 'classes()' },
})
export class CommandList {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CommandListPrimitive).state;

  protected readonly classes = computed(() =>
    cn(
      'max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto outline-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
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

  protected readonly classes = computed(() => cn('text-center text-sm data-empty:py-6', this.userClass()));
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
    cn(
      'overflow-hidden p-1 text-foreground **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:text-muted-foreground',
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

  protected readonly classes = computed(() => cn('-mx-1 h-px bg-border', this.userClass()));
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
  ],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg
      lucideCheck
      class="ml-auto opacity-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-data-[checked=true]/command-item:opacity-100"
    />
  `,
})
export class CommandItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CommandItemPrimitive).state;

  protected readonly classes = computed(() =>
    cn(
      "group/command-item relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none in-data-[slot=dialog-content]:rounded-lg! data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-muted data-highlighted:text-foreground data-selected:bg-muted data-selected:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-highlighted:*:[svg]:text-foreground data-selected:*:[svg]:text-foreground",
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
    cn(
      'ml-auto text-xs tracking-widest text-muted-foreground group-data-highlighted/command-item:text-foreground group-data-selected/command-item:text-foreground',
      this.userClass(),
    ),
  );
}
