import { Component, computed, inject, input, signal } from '@angular/core';
import { LucideCheck, LucideClipboard } from '@lucide/angular';
import { toast } from '@/components/ui/toast/toast';
import type { Palette, Swatch } from './colors-data';
import { ColorsState, colorValue } from './colors';

// Upstream's components/color.tsx. Its copied check stays until the page reloads (timeout 0).
@Component({
  selector: 'button[docsColorSwatch]',
  imports: [LucideCheck, LucideClipboard],
  host: {
    type: 'button',
    class:
      'group relative flex aspect-[3/1] w-full flex-1 cursor-pointer flex-col gap-2 text-(--text) sm:aspect-[2/3] sm:h-auto sm:w-auto [&>svg]:absolute [&>svg]:top-4 [&>svg]:right-4 [&>svg]:z-10 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:opacity-0 [&>svg]:transition-opacity',
    '[attr.aria-label]': "'Copy ' + palette().name + '-' + swatch().scale",
    '[attr.data-last-copied]': 'state.lastCopied() === value()',
    '[style.--bg]': 'swatch().oklch',
    '[style.--text]': 'swatch().foreground',
    '(click)': 'copy()',
  },
  template: `
    @if (copied()) {
      <svg lucideCheck class="group-hover:opacity-100 group-data-[last-copied=true]:opacity-100" />
    } @else {
      <svg lucideClipboard class="group-hover:opacity-100" />
    }
    <div class="border-ghost w-full flex-1 rounded-md bg-(--bg) after:rounded-lg after:border-input md:rounded-lg"></div>
    <div class="flex w-full flex-col items-center justify-center gap-1">
      <span class="font-mono text-xs text-muted-foreground tabular-nums transition-colors group-hover:text-foreground group-data-[last-copied=true]:text-primary sm:hidden xl:flex">{{ palette().name }}-{{ swatch().scale }}</span>
      <span class="hidden font-mono text-xs text-muted-foreground tabular-nums transition-colors group-hover:text-foreground group-data-[last-copied=true]:text-primary sm:flex xl:hidden">{{ swatch().scale }}</span>
    </div>
  `,
})
export class ColorSwatch {
  readonly palette = input.required<Palette>();
  readonly swatch = input.required<Swatch>({ alias: 'docsColorSwatch' });

  protected readonly state = inject(ColorsState);
  protected readonly copied = signal(false);
  protected readonly value = computed(() => colorValue(this.palette(), this.swatch(), this.state.format()));

  protected copy(): void {
    const value = this.value();
    navigator.clipboard.writeText(value).then(
      () => this.copied.set(true),
      () => undefined,
    );
    this.state.setLastCopied(value);
    toast.success(`Copied ${value} to clipboard.`);
  }
}
