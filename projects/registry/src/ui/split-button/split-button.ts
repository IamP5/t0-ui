import { Component, afterRenderEffect, computed, inject, input, signal, untracked } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { MenuTrigger as MenuTriggerPrimitive } from '@ui-sdk/angular/menu';
import type { ClassValue } from 'clsx';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { ButtonGroupSeparator, buttonGroupVariants } from '@/components/ui/button-group/button-group';
import { cn, override } from '@/lib/utils';

// The whole pill shrinks while its action is pressed, and not while the chevron is: the menu opens
// from the chevron and would not shrink with it. So no button shrinks on its own.
const pressClasses = 'motion-press not-has-[>[data-slot=button]:active]:[--motion-press-scale:1] *:[--motion-press-scale:1]';

const iconSizes: Record<ButtonSize, ButtonSize> = {
  default: 'icon',
  xs: 'icon-xs',
  sm: 'icon-sm',
  lg: 'icon-lg',
  icon: 'icon',
  'icon-xs': 'icon-xs',
  'icon-sm': 'icon-sm',
  'icon-lg': 'icon-lg',
};

/**
 * One pill of two buttons: a `t0SplitButtonAction` and, in a `t0Menu`, a `t0SplitButtonTrigger` that
 * opens the alternatives. It draws the line between them.
 */
@Component({
  selector: '[t0SplitButton]',
  exportAs: 't0SplitButton',
  imports: [ButtonGroupSeparator],
  host: {
    role: 'group',
    'data-slot': 'split-button',
    'data-orientation': 'horizontal',
    '[class]': 'classes()',
  },
  template: `
    <ng-content select="[t0SplitButtonAction]" />
    <div t0ButtonGroupSeparator orientation="vertical"></div>
    <ng-content />
  `,
})
export class SplitButton {
  readonly variant = input<ButtonVariant>('default');
  /** The size of the action. The chevron is the square of the same height. */
  readonly size = input<ButtonSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override(cn(buttonGroupVariants(), pressClasses), this.userClass()));
}

/** The action of a split button. Give it a `label` and a new label fades in while the width follows. */
@Component({
  selector: 'button[t0SplitButtonAction]',
  exportAs: 't0SplitButtonAction',
  imports: [ActionSwap, ActionSwapItem],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-variant]': 'root.variant()',
    '[attr.data-size]': 'root.size()',
  },
  template: `
    <ng-content />
    @if (value(); as value) {
      <span t0ActionSwap [value]="value">
        @for (text of labels(); track text) {
          <span t0ActionSwapItem [value]="text">{{ text }}</span>
        }
      </span>
    }
  `,
})
export class SplitButtonAction {
  /** The text of the action. A new one fades in while the width follows. Without it the content is the label. */
  readonly label = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly root = inject(SplitButton);
  // A new label is drawn hidden first and shown on the next frame, so that it fades in. The label that
  // went out stays until the next change, so that it fades out.
  readonly #shown = signal<string | undefined>(undefined);
  readonly #gone = signal<string | undefined>(undefined);
  protected readonly value = computed(() => this.#shown() ?? this.label());
  protected readonly labels = computed(() => [
    ...new Set([this.#gone(), this.value(), this.label()].filter((text) => text !== undefined)),
  ]);
  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: this.root.variant(), size: this.root.size() }), this.userClass()),
  );

  constructor() {
    afterRenderEffect((onCleanup) => {
      const label = this.label();
      const show = () => {
        const shown = this.#shown();
        if (shown === label) return;
        if (shown !== undefined) this.#gone.set(shown);
        this.#shown.set(label);
      };
      // The browser has to draw the new label hidden once, or it has nothing to fade from.
      if (untracked(this.#shown) === undefined || typeof requestAnimationFrame !== 'function') return untracked(show);
      const frame = requestAnimationFrame(show);
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }
}

/**
 * The chevron of a split button, which opens its menu. Put it in a `t0Menu`, before its `t0MenuContent`.
 * It is named "More actions" unless it has an `aria-label`.
 */
@Component({
  selector: 'button[t0SplitButtonTrigger]',
  imports: [LucideChevronDown],
  hostDirectives: [{ directive: MenuTriggerPrimitive, inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'] }],
  host: {
    '[class]': 'classes()',
    '[attr.data-variant]': 'root.variant()',
    '[attr.data-size]': 'size()',
    '[attr.aria-label]': 'label()',
  },
  template: `<svg lucideChevronDown class="motion-morph group-aria-expanded/button:rotate-180" />`,
})
export class SplitButtonTrigger {
  /** Give it a word the other buttons of the page do not have, such as the name of the action. */
  readonly label = input('More actions', { alias: 'aria-label' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly root = inject(SplitButton);
  protected readonly size = computed(() => iconSizes[this.root.size()]);
  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: this.root.variant(), size: this.size() }), this.userClass()),
  );
}
