import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'carousel/carousel.ts';

// Only the previous and next buttons draw a color. The slides hold what the app puts in them.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Carousel', {
      children: [part(FILE, 'CarouselPrevious'), part(FILE, 'CarouselNext')],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the CarouselPrevious draws its icon and name at 50% opacity',
    file: FILE,
    find: "'absolute touch-manipulation rounded-full group-data-[orientation=horizontal]/carousel:inset-y-0 group-data-[orientation=horizontal]/carousel:-left-12",
    replace:
      "'absolute touch-manipulation rounded-full text-muted-foreground/50 group-data-[orientation=horizontal]/carousel:inset-y-0 group-data-[orientation=horizontal]/carousel:-left-12",
    expect: 'NEW',
  },
  {
    name: 'the CarouselNext names a text color that is not a theme token',
    file: FILE,
    find: "'absolute touch-manipulation rounded-full group-data-[orientation=horizontal]/carousel:inset-y-0 group-data-[orientation=horizontal]/carousel:-right-12",
    replace:
      "'absolute touch-manipulation rounded-full text-brand group-data-[orientation=horizontal]/carousel:inset-y-0 group-data-[orientation=horizontal]/carousel:-right-12",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '80afae5467c2', commit: 'c127962' };
