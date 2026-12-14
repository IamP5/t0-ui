export interface CommentReaction {
  readonly name: string;
  /** How many other people have it. */
  readonly others: number;
}

export interface ThreadComment {
  readonly id: number;
  /** The comment this one answers. */
  readonly replyTo?: number;
  readonly author: string;
  readonly initials: string;
  readonly time: string;
  readonly text: string;
  readonly reactions: readonly CommentReaction[];
  /** The names of the reactions that you gave. */
  readonly mine: readonly string[];
}

export const EMOJI = [
  { name: 'Thumbs up', emoji: '👍' },
  { name: 'Heart', emoji: '❤️' },
  { name: 'Party', emoji: '🎉' },
  { name: 'Eyes', emoji: '👀' },
] as const;

export const COMMENTS: readonly ThreadComment[] = [
  {
    id: 1,
    author: 'Maya Chen',
    initials: 'MC',
    time: '2 hours ago',
    text: 'I tested the new review step with five people. All of them found the total, and four changed the address without help. The fifth looked for an edit link beside the address and did not see that the whole row opens. We should draw a link there. I would also move the delivery date above the button, because three people asked for it before they paid. The recordings are in the project folder.',
    reactions: [
      { name: 'Thumbs up', others: 4 },
      { name: 'Eyes', others: 1 },
    ],
    mine: ['Thumbs up'],
  },
  {
    id: 2,
    replyTo: 1,
    author: 'Leo Martin',
    initials: 'LM',
    time: '1 hour ago',
    text: 'Good find. I will add the link today.',
    reactions: [{ name: 'Heart', others: 1 }],
    mine: [],
  },
  {
    id: 3,
    author: 'Nora Haddad',
    initials: 'NH',
    time: '20 minutes ago',
    text: 'Can we keep the promo code field on the first page? Support gets fewer questions that way.',
    reactions: [],
    mine: [],
  },
];
