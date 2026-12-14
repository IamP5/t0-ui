import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'announcement-bar/announcement-bar.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'AnnouncementBar', {
      children: [
        part(FILE, 'AnnouncementBarContent', { children: [part(FILE, 'AnnouncementBarItem')] }),
        part(FILE, 'AnnouncementBarPause'),
        part(FILE, 'AnnouncementBarClose'),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the text of the primary bar at 40% opacity',
    file: FILE,
    find: "primary: 'bg-primary text-primary-foreground border-transparent'",
    replace: "primary: 'bg-primary text-primary-foreground/40 border-transparent'",
    expect: 'NEW',
  },
  {
    name: 'the buttons have half a hover color again, which lets the primary color through',
    file: FILE,
    find: "'dark:hover:bg-muted ",
    replace: "'dark:hover:bg-muted/50 ",
    expect: 'NEW',
  },
  {
    name: 'the messages name a text color that is not a theme token',
    file: FILE,
    find: "'min-w-0 text-balance ",
    replace: "'min-w-0 text-brand text-balance ",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '7722d118e641', commit: '104b929' };
