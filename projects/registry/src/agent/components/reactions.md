Use it where people react to a post, a comment or a page. For filters use Chip Group, and for a score use Rating. For reactions on a chat message that nobody presses use the reactions of Bubble.

Write `multiple` on the group. Without it a person has one reaction at a time.

The value holds only the reactions of this person. The count is a number of the app, so add the person's own: `[value]="reaction.others + (mine().includes(reaction.name) ? 1 : 0)"`. When a server refuses a change, set the value back.

Give the group an `aria-label`, and each emoji `role="img"` with an `aria-label`, so the button is named "Heart 5". Write `t0ReactionCount` as a direct child of `t0Reaction`.

Do not add `motion-pop` or a key to play the pop. The emoji pops when the reaction becomes pressed.

A single like button is a `t0Reaction` on its own with `[(pressed)]`.

For another color of a given reaction write four classes: `data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary`.
