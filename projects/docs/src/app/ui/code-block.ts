import { Component, input, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-code-block',
  imports: [Button],
  host: { class: 'block min-w-0' },
  template: `
    <div class="relative rounded-lg border bg-muted/40">
      <div class="flex items-center justify-between gap-2 border-b px-3 py-1.5">
        <span class="text-xs font-medium text-muted-foreground">{{ label() }}</span>
        <button
          t0Button
          variant="ghost"
          size="xs"
          type="button"
          (click)="copy()"
          [attr.aria-label]="'Copy ' + label()"
        >
          {{ copied() ? 'Copied' : 'Copy' }}
        </button>
      </div>
      <pre
        class="overflow-auto p-3 font-mono text-xs leading-relaxed"
        [class.max-h-96]="!wrap()"
        [class.whitespace-pre-wrap]="wrap()"
        [class.break-all]="wrap()"
        tabindex="0"
        [attr.aria-label]="label()"
      ><code>{{ code() }}</code></pre>
      <span class="sr-only" aria-live="polite">{{ copied() ? label() + ' copied' : '' }}</span>
    </div>
  `,
})
export class DocsCodeBlock {
  readonly code = input.required<string>();
  readonly label = input.required<string>();
  /** Wrap long lines instead of scrolling, for one-line commands. */
  readonly wrap = input(false);
  protected readonly copied = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.code());
    } catch {
      return;
    }
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), 1500);
  }
}
