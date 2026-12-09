import { Component, DestroyRef, ElementRef, ViewContainerRef, inject, signal, viewChild } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { lazy, whenIdle } from '../../shell/lazy';

const isTyping = (target: EventTarget | null) =>
  (target instanceof HTMLElement && target.isContentEditable) ||
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLSelectElement;

// The header draws the button on first paint. The dialog loads on idle, or at once when the reader opens it
// first. A dynamic import and not @defer, whose runtime adds 11 kB to the initial script.
@Component({
  selector: 'site-command-menu',
  imports: [Button],
  host: { class: 'contents', '(document:keydown)': 'toggle($event)' },
  template: `
    <button
      #trigger
      t0Button
      variant="outline"
      class="relative h-8 w-full justify-start rounded-lg border-none bg-muted pl-3 text-foreground shadow-none transition-colors hover:bg-muted/50 md:w-48 lg:w-40 xl:w-64 dark:bg-card"
      (click)="show()"
    >
      <span class="hidden xl:inline-flex">Search documentation...</span>
      <span class="inline-flex xl:hidden">Search...</span>
    </button>
    <ng-container #dialog />
  `,
})
export class CommandMenu {
  private readonly open = signal(false);
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly outlet = viewChild.required('dialog', { read: ViewContainerRef });
  private loading?: Promise<void>;
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    whenIdle(() => this.load());
  }

  protected show(): void {
    this.open.set(true);
    this.load();
  }

  protected toggle(event: KeyboardEvent): void {
    if (!((event.key === 'k' && (event.metaKey || event.ctrlKey)) || event.key === '/') || isTyping(event.target)) return;
    event.preventDefault();
    this.open.update((open) => !open);
    this.load();
  }

  private load(): void {
    this.loading ??= lazy(() => import('./command-menu-dialog')).then(({ CommandMenuDialog }) => {
      if (this.destroyRef.destroyed) return;
      const dialog = this.outlet().createComponent(CommandMenuDialog);
      dialog.setInput('open', this.open);
      dialog.setInput('returnFocus', this.trigger().nativeElement);
    });
  }
}
