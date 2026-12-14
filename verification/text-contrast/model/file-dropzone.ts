import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'file-dropzone/file-dropzone.ts';

// The zone draws its tint under whatever an empty state holds and under loose text. The trigger is a
// Button, which model/button.ts measures. On the tint of the zone its variants fail in one state,
// the hovered default, which is a recorded finding of the Button on every surface. A file is an
// Attachment with a class for its focus ring, so model/attachment.ts measures its text.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'FileInputDropzone', {
      children: [
        part(FILE, 'FileInputDropzoneIcon'),
        part('empty/empty.ts', 'EmptyHeader', {
          children: [part(FILE, 'FileInputDropzoneIcon'), part('empty/empty.ts', 'EmptyTitle'), part('empty/empty.ts', 'EmptyDescription')],
        }),
      ],
    }),
    on: ANYWHERE,
  },
  {
    ...part('attachment/attachment.ts', 'Attachment', {
      children: [part('attachment/attachment.ts', 'AttachmentActions', { children: [part(FILE, 'FileInputItemRemove')] })],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the zone takes the text color as its surface while files are over it',
    file: FILE,
    find: 'data-drag-accept:bg-muted/50',
    replace: 'data-drag-accept:bg-foreground',
    expect: 'NEW',
  },
  {
    name: 'the icon takes the color of its own background',
    file: FILE,
    find: 'bg-muted text-foreground',
    replace: 'bg-muted text-muted',
    expect: 'NEW',
  },
  {
    name: 'the zone names a surface that is not a theme token',
    file: FILE,
    find: 'data-drag-accept:bg-muted/50',
    replace: 'data-drag-accept:bg-brand/50',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '4dd7cc1314df', commit: '104b929e' };
