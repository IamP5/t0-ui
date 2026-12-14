import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'image-compare/image-compare.ts';

export const roots: readonly Root[] = [
  // The thumb covers the image under it, so its icon is on the thumb alone. The frame around it is an image.
  { ...part(FILE, 'ImageCompareHandle', { member: 'thumbClasses' }), on: ANYWHERE },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ImageCompare', member: 'classes', why: 'the frame holds images, and its color shows while they load' },
  { file: FILE, cls: 'ImageCompareHandle', member: 'classes', why: 'its color is the line, which holds nothing' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the icon of the thumb takes the color of the thumb',
    file: FILE,
    find: 'text-black',
    replace: 'text-white/80',
    expect: 'NEW',
  },
  {
    name: 'the frame names a background that is not a theme token',
    file: FILE,
    find: 'bg-muted',
    replace: 'bg-surface',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '15d6695e8d56', commit: '78aae6a' };
