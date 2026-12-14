import { Component, DestroyRef, ElementRef, booleanAttribute, computed, inject, input, output, signal } from '@angular/core';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { toggle } from '@ui-sdk/core/toggle';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { injectViewTransition } from '@/lib/flip';
import { override } from '@/lib/utils';

export type ThemeMode = 'light' | 'dark';
export type ThemeSwitchSize = Extract<ButtonSize, `icon${string}`>;

// ui-sdk's toggle, pressed while the mode is dark. It takes the primitive and not the `Toggle`
// directive, because `pressed` comes from `mode` and a host directive takes its inputs from the
// template alone. ui-sdk sets `data-slot="toggle"` on it.
//
// Each icon has two elements: `motion-swap` fades the outer one, and the svg in it turns.
@Component({
  selector: 'button[t0ThemeSwitch]',
  exportAs: 't0ThemeSwitch',
  host: {
    'aria-label': 'Dark mode',
    '[attr.data-mode]': 'mode()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-instant]': "opening() ? '' : null",
    '[class]': 'classes()',
  },
  template: `
    <span class="motion-swap" aria-hidden="true">
      <span [attr.data-swap]="mode() === 'dark' ? 'out' : null">
        <svg
          class="motion-morph group-data-pressed/button:rotate-90"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
          />
        </svg>
      </span>
      <span [attr.data-swap]="mode() === 'dark' ? null : 'out'">
        <svg
          class="motion-morph group-not-data-pressed/button:-rotate-90"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M21 12.5A9 9 0 1 1 11.5 3a7 7 0 0 0 9.5 9.5z" />
        </svg>
      </span>
    </span>
  `,
})
export class ThemeSwitch {
  /** The theme the page shows now. The switch does not keep it. */
  readonly mode = input.required<ThemeMode>();
  readonly variant = input<ButtonVariant>('outline');
  readonly size = input<ThemeSwitchSize>('icon');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly focusableWhenDisabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  /** The theme to change to. What the listener writes before it returns is in the picture that opens. */
  readonly modeChange = output<ThemeMode>();

  readonly #button = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #destroyRef = inject(DestroyRef);
  readonly #transition = injectViewTransition();

  readonly handle = usePrimitive(toggle, () => ({
    pressed: this.mode() === 'dark',
    disabled: this.disabled(),
    focusableWhenDisabled: this.focusableWhenDisabled(),
    onPressedChange: (dark, { event }) => this.#change(dark ? 'dark' : 'light', event),
  }));
  readonly state = usePart(this.handle, 'root').state;

  /** While the circle opens. The button is then in the new colors at once, where it would fade to them inside the new picture. */
  protected readonly opening = signal(false);
  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );

  #change(mode: ThemeMode, event: Event | undefined): void {
    // The click of a key, of a screen reader or of an agent has no place, and its `detail` is 0.
    const origin = event instanceof MouseEvent && event.detail > 0 ? { x: event.clientX, y: event.clientY } : this.#button;
    // The browser calls this a frame later, when the switch can be gone.
    const update = () => {
      if (this.#destroyRef.destroyed) return;
      this.opening.set(true);
      this.modeChange.emit(mode);
    };
    void this.#transition(update, { origin }).finally(() => this.opening.set(false));
  }
}
