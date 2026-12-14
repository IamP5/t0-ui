import { Component, computed, signal, viewChild } from '@angular/core';
import { Presence, presenceList } from '@/lib/presence';
import { Comment } from './components/comment';
import { CommentForm } from './components/comment-form';
import { COMMENTS, type ThreadComment } from './components/comments';

@Component({
  selector: 't0-comments-01',
  imports: [Comment, CommentForm, Presence],
  host: { class: 'flex min-h-svh w-full justify-center p-4 md:p-10' },
  template: `
    <section aria-labelledby="comments-title" class="flex w-full max-w-2xl flex-col gap-4">
      <header class="flex items-baseline gap-2">
        <h2 id="comments-title" class="text-lg font-semibold">Comments</h2>
        <p role="status" class="text-sm text-muted-foreground tabular-nums">{{ comments().length }}<span class="sr-only"> comments</span></p>
      </header>
      <!-- A new comment opens its own height. The space between two comments is inside it, so it grows along. -->
      <ol class="-my-3 flex flex-col">
        @for (row of rows(); track row.item.id) {
          <li
            class="motion-presence motion-fade motion-morph grid min-w-0 grid-rows-[1fr] data-starting-style:grid-rows-[0fr]"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
          >
            <div class="min-h-0 min-w-0 overflow-y-clip">
              <t0-comment
                class="py-3"
                [class]="row.item.replyTo ? 'ms-11' : ''"
                [comment]="row.item"
                (react)="react(row.item.id, $event)"
                (reply)="replyTo.set(row.item); form().focus()"
              />
            </div>
          </li>
        }
      </ol>
      <t0-comment-form class="border-t pt-4" [replyTo]="replyTo()?.author ?? null" (post)="post($event)" (cancel)="replyTo.set(null)" />
    </section>
  `,
})
export class Comments01 {
  protected readonly comments = signal<readonly ThreadComment[]>(COMMENTS);
  protected readonly replyTo = signal<ThreadComment | null>(null);
  protected readonly form = viewChild.required(CommentForm);

  /** Each comment, and its replies under it. */
  private readonly thread = computed(() => {
    const all = this.comments();
    return all.filter(({ replyTo }) => !replyTo).flatMap((comment) => [comment, ...all.filter(({ replyTo }) => replyTo === comment.id)]);
  });
  protected readonly rows = presenceList(this.thread, ({ id }) => id);

  protected react(id: number, mine: string[]): void {
    this.comments.update((all) => all.map((comment) => (comment.id === id ? { ...comment, mine } : comment)));
  }

  protected post(text: string): void {
    const answered = this.replyTo();
    const comment: ThreadComment = {
      id: this.comments().length + 1,
      author: 'You',
      initials: 'Y',
      time: 'Just now',
      text,
      reactions: [],
      mine: [],
      // A reply to a reply goes under the same comment, so the thread is never deeper than one level.
      ...(answered && { replyTo: answered.replyTo ?? answered.id }),
    };
    this.comments.update((all) => [...all, comment]);
    this.replyTo.set(null);
  }
}
