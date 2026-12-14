import { Component, computed, signal } from '@angular/core';
import { LucideSmilePlus } from '@lucide/angular';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';
import { PopupLazy } from '@/lib/popup';
import { Presence, presenceList } from '@/lib/presence';

const EMOJI = [
  { name: 'Thumbs up', emoji: '👍', others: 3 },
  { name: 'Heart', emoji: '❤️', others: 0 },
  { name: 'Party', emoji: '🎉', others: 1 },
  { name: 'Eyes', emoji: '👀', others: 0 },
  { name: 'Rocket', emoji: '🚀', others: 0 },
];

@Component({
  selector: 'docs-reactions-picker-demo',
  imports: [
    LucideSmilePlus,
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
  template: `
    <div class="flex w-full max-w-sm flex-col gap-3">
      <p class="text-sm">The new office opens on Monday. There is cake at ten.</p>
      <div t0Reactions multiple [(value)]="mine" aria-label="Reactions" class="outline-none">
        @for (row of rows(); track row.item.name) {
          <button
            t0Reaction
            [value]="row.item.name"
            class="motion-presence motion-fade motion-zoom"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
            (exited)="row.done()"
          >
            <span role="img" [attr.aria-label]="row.item.name">{{ row.item.emoji }}</span>
            <span t0ReactionCount [value]="row.item.others + (mine().includes(row.item.name) ? 1 : 0)"></span>
          </button>
        }
        <ng-container t0Popover>
          <button t0PopoverTrigger variant="ghost" size="icon-sm" aria-label="Add a reaction"><svg lucideSmilePlus /></button>
          <div t0PopoverContent side="top" aria-label="Pick a reaction" class="w-auto flex-row gap-1 p-1">
            <ng-container *t0PopupLazy>
              @for (reaction of all; track reaction.name) {
                <button t0PopoverClose variant="ghost" size="icon-sm" [attr.aria-label]="reaction.name" (click)="add(reaction.name)">
                  {{ reaction.emoji }}
                </button>
              }
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class ReactionsPickerDemo {
  protected readonly all = EMOJI;
  protected readonly mine = signal<string[]>([]);
  // A reaction that nobody has any more leaves the row.
  private readonly used = computed(() => EMOJI.filter(({ name, others }) => others > 0 || this.mine().includes(name)));
  protected readonly rows = presenceList(this.used, (reaction) => reaction.name);

  protected add(name: string) {
    this.mine.update((mine) => (mine.includes(name) ? mine : [...mine, name]));
  }
}
