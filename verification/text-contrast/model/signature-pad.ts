import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'signature-pad/signature-pad.ts';

// The Clear button holds ButtonStyle, whose classes button.ts covers. The root gives it the color of
// text outside an invalid field.
export const roots: readonly Root[] = [{ ...part(FILE, 'SignaturePad'), on: ANYWHERE }];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'SignaturePadCanvas', member: 'classes', why: 'a canvas holds ink and no text' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the text in a SignaturePad at 50% opacity',
    file: FILE,
    find: 'text-foreground',
    replace: 'text-foreground/50',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'd8607f917988', commit: '7c45a467' };
