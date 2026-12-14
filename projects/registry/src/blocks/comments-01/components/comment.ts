import { Component, computed, input, output } from '@angular/core';
import { LucideFaceSlightlySmilingPlus } from '@lucide/angular';
import { Avatar, AvatarFallback } from '@/components/ui/avatar/avatar';
import { Button } from '@/components/ui/button/button';
import { ExpandableText, ExpandableTextContent, ExpandableTextTrigger } from '@/components/ui/expandable-text/expandable-text';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';
import { Flip, FlipItem } from '@/lib/flip';
import { PopupLazy } from '@/lib/popup';
import { Presence, presenceList } from '@/lib/presence';
import { pressOnce } from '@/lib/press';
import { EMOJI, type ThreadComment } from './comments';

@Component({
  selector: 't0-comment',
  imports: [
    Avatar,
    AvatarFallback,
    Button,
    ExpandableText,
    ExpandableTextContent,
    ExpandableTextTrigger,
    Flip,
    FlipItem,
    LucideFaceSlightlySmilingPlus,
    Popover,
    PopoverClose,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
    Presence,
    Reaction,
    ReactionCount,
    Reactions,
  ],
  host: { class: 'flex gap-3' },
  template: `
    <span t0Avatar aria-hidden="true"><span t0AvatarFallback>{{ comment().initials }}</span></span>
    <div class="flex min-w-0 flex-1 flex-col gap-2">
      <p class="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span class="font-medium">{{ comment().author }}</span>
        <span class="text-xs text-muted-foreground">{{ comment().time }}</span>
      </p>
      <div t0ExpandableText #text="t0ExpandableText" class="text-sm">
        <p t0ExpandableTextContent class="wrap-anywhere whitespace-pre-line">{{ comment().text }}</p>
        <button
          t0ExpandableTextTrigger
          [attr.aria-label]="(text.state().open ? 'Show less' : 'Show more') + ' of the comment by ' + name()"
        ></button>
      </div>
      <!-- A reaction that comes or goes moves the ones after it, and they glide to their new places. -->
      <div
        t0Reactions
        t0Flip
        multiple
        [value]="mine()"
        (valueChange)="react.emit($event)"
        [attr.aria-label]="'Reactions to ' + name()"
        class="outline-none"
      >
        @for (row of rows(); track row.item.name) {
          <button
            t0Reaction
            [t0FlipItem]="row.item.name"
            [value]="row.item.name"
            class="motion-presence motion-fade motion-zoom"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
            (exited)="row.done()"
          >
            <span role="img" [attr.aria-label]="row.item.name">{{ row.item.emoji }}</span>
            <span t0ReactionCount [value]="row.item.count"></span>
          </button>
        }
        <ng-container t0Popover>
          <button t0PopoverTrigger t0FlipItem="picker" variant="ghost" size="icon-sm" [attr.aria-label]="'Add a reaction to ' + name()">
            <svg lucideFaceSlightlySmilingPlus />
          </button>
          <div t0PopoverContent side="top" aria-label="Pick a reaction" class="w-auto flex-row gap-1 p-1">
            <ng-container *t0PopupLazy>
              @for (reaction of emoji; track reaction.name) {
                <button
                  t0PopoverClose
                  variant="ghost"
                  size="icon-sm"
                  [attr.aria-label]="reaction.name"
                  (keydown)="pressOnce($event)"
                  (click)="add(reaction.name)"
                >
                  {{ reaction.emoji }}
                </button>
              }
            </ng-container>
          </div>
        </ng-container>
        <button
          t0Button
          t0FlipItem="reply"
          variant="ghost"
          size="sm"
          [attr.aria-label]="'Reply to ' + name()"
          (keydown)="pressOnce($event)"
          (action)="reply.emit()"
        >
          Reply
        </button>
      </div>
    </div>
  `,
})
export class Comment {
  readonly comment = input.required<ThreadComment>();
  /** What the names of its controls call it. Two comments of one author need two names, or a screen reader and an agent cannot tell their buttons apart. */
  readonly label = input<string>();
  /** The names of all the reactions you give now. */
  readonly react = output<string[]>();
  readonly reply = output<void>();

  /** Both buttons move focus, and a key that stays down would go on in the next control. */
  protected readonly pressOnce = pressOnce;
  protected readonly emoji = EMOJI;
  protected readonly name = computed(() => this.label() ?? this.comment().author);
  protected readonly mine = computed(() => [...this.comment().mine]);
  // A reaction that nobody has any more leaves the row.
  private readonly used = computed(() =>
    EMOJI.map((reaction) => {
      const others = this.comment().reactions.find(({ name }) => name === reaction.name)?.others ?? 0;
      return { ...reaction, count: others + (this.mine().includes(reaction.name) ? 1 : 0) };
    }).filter(({ count }) => count > 0),
  );
  protected readonly rows = presenceList(this.used, ({ name }) => name);

  protected add(name: string): void {
    if (!this.mine().includes(name)) this.react.emit([...this.mine(), name]);
  }
}
