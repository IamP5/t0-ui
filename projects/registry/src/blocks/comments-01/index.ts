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
        <h2 id="comments-title" class="font-heading text-lg font-semibold">Comments</h2>
        <p role="status" class="text-sm text-muted-foreground tabular-nums">{{ comments().length }}<span class="sr-only"> comments</span></p>
      </header>
      <!-- A new comment opens its own height. The space between two comments is inside it, so it grows along. -->
      <ol class="-my-3 flex flex-col">
        @for (row of rows(); track row.item.id) {
          <li
            class="motion-presence motion-fade motion-morph grid min-w-0 grid-rows-[1fr] data-ending-style:grid-rows-[0fr] data-starting-style:grid-rows-[0fr]"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
            (exited)="row.done()"
          >
            <div class="min-h-0 min-w-0 overflow-y-clip">
              <t0-comment
                class="py-3"
                [class]="row.item.replyTo ? 'ms-11' : ''"
                [comment]="row.item"
                [label]="names().get(row.item.id)"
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
  /**
   * What the controls of a comment call it: its author. Where one author has several comments, each of them has its
   * number too, because an agent takes "Reply to You" for every name that holds it. With real data, say the time.
   */
  protected readonly names = computed(() => {
    const all = this.comments();
    return new Map(
      all.map(({ id, author }) => {
        const theirs = all.filter((comment) => comment.author === author);
        return [id, theirs.length > 1 ? author + ' (' + (theirs.findIndex((comment) => comment.id === id) + 1) + ')' : author] as const;
      }),
    );
  });

  protected react(id: number, mine: string[]): void {
    this.comments.update((all) => all.map((comment) => (comment.id === id ? { ...comment, mine } : comment)));
  }

  protected post(text: string): void {
    const answered = this.replyTo();
    const comment: ThreadComment = {
      id: Math.max(0, ...this.comments().map(({ id }) => id)) + 1,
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
