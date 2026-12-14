import { Component, ElementRef, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 't0-comment-form',
  imports: [Button, LucideX, Textarea],
  host: { class: 'block' },
  template: `
    <form class="flex flex-col" (submit)="send($event)">
      <div class="motion-fold" [attr.data-open]="replyTo() ? '' : null" [attr.inert]="replyTo() ? null : ''">
        <div>
          <div class="flex items-center justify-between gap-2 pb-2 text-sm text-muted-foreground">
            <span class="truncate">Reply to {{ name() }}</span>
            <button t0Button variant="ghost" size="icon-xs" aria-label="Cancel the reply" (action)="cancel.emit(); focus()"><svg lucideX /></button>
          </div>
        </div>
      </div>
      <textarea
        #field
        t0Textarea
        autoResize
        submitShortcut="mod+enter"
        class="max-h-48"
        [attr.aria-label]="replyTo() ? 'Reply to ' + name() : 'Comment'"
        placeholder="Write a comment"
        [(value)]="text"
      ></textarea>
      <button t0Button type="submit" class="mt-2 self-end" focusableWhenDisabled [disabled]="!text().trim()">
        {{ replyTo() ? 'Reply' : 'Comment' }}
      </button>
    </form>
  `,
})
export class CommentForm {
  /** Who the next comment answers. */
  readonly replyTo = input<string | null>(null);
  readonly post = output<string>();
  readonly cancel = output<void>();

  protected readonly text = signal('');
  // The line still folds away when there is no one to answer, so it keeps the last name.
  protected readonly name = linkedSignal<string | null, string>({
    source: this.replyTo,
    computation: (name, previous) => name ?? previous?.value ?? '',
  });
  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');

  focus(): void {
    this.field().nativeElement.focus();
  }

  protected send(event: Event): void {
    event.preventDefault();
    const text = this.text().trim();
    if (!text) return;
    this.text.set('');
    this.focus();
    this.post.emit(text);
  }
}
