export type ChangeKind = 'New' | 'Improved' | 'Fixed';

export interface Release {
  readonly version: string;
  /** A day such as `2026-11-24`. */
  readonly date: string;
  readonly title: string;
  readonly description: string;
  readonly changes: readonly { readonly kind: ChangeKind; readonly text: string }[];
}

/** Newest first. */
export const RELEASES: readonly Release[] = [
  {
    version: '4.6.0',
    date: '2026-12-02',
    title: 'Uploads that pick up where they stopped',
    description: 'A large file no longer starts over when the connection drops or the laptop goes to sleep.',
    changes: [
      { kind: 'New', text: 'An upload resumes by itself, also after a reload of the page.' },
      { kind: 'Improved', text: 'Files go up in parts, so a 2 GB video is ready in about half the time.' },
      { kind: 'Fixed', text: 'The progress bar no longer jumps back when a part is sent again.' },
    ],
  },
  {
    version: '4.5.2',
    date: '2026-11-18',
    title: 'Exports keep accented names',
    description: 'A CSV file now opens with the right letters in every spreadsheet app.',
    changes: [
      { kind: 'Fixed', text: 'Names such as Zoë and Håkon are written as they are read.' },
      { kind: 'Fixed', text: 'An empty date is an empty cell, and not January 1, 1970.' },
    ],
  },
  {
    version: '4.5.0',
    date: '2026-11-04',
    title: 'Shared views',
    description: 'Save a filter, give it a name and send the link. Everyone who opens it sees the same list.',
    changes: [
      { kind: 'New', text: 'A view has its own address and keeps its order and its columns.' },
      { kind: 'New', text: 'Choose who can change a view, and who can only open it.' },
      { kind: 'Improved', text: 'The filter menu remembers what you picked last.' },
    ],
  },
  {
    version: '4.4.0',
    date: '2026-10-15',
    title: 'Keyboard shortcuts everywhere',
    description: 'Move, copy and close an item without the mouse. Press the question mark to see every key.',
    changes: [
      { kind: 'New', text: 'A list of all shortcuts, with a search field.' },
      { kind: 'Improved', text: 'The arrow keys work in the board as they do in the list.' },
    ],
  },
  {
    version: '4.3.1',
    date: '2026-09-30',
    title: 'Reminders follow your time zone',
    description: 'A reminder for nine in the morning arrives at nine where you are.',
    changes: [
      { kind: 'Fixed', text: 'A reminder you set before a trip moves with you.' },
      { kind: 'Improved', text: 'The time zone is written next to every time you pick.' },
    ],
  },
];
