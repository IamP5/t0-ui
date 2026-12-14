import { ANYWHERE, part, type Confirmed, type Mutation, type Root, type TemplateNoText } from '../model';

const FILE = 'attachment/attachment.ts';

// An attachment draws its own surface. The media holds an icon, a spinner or an image in shadcn's
// examples, and it is measured as text, so a file extension written in it is covered too. The
// trigger sets no color and holds no text.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Attachment', {
      children: [
        part(FILE, 'AttachmentMedia'),
        part(FILE, 'AttachmentContent', {
          children: [part(FILE, 'AttachmentTitle'), part(FILE, 'AttachmentDescription'), part(FILE, 'AttachmentProgress')],
        }),
        part(FILE, 'AttachmentActions', { children: [part(FILE, 'AttachmentAction')] }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const templateNoText: readonly TemplateNoText[] = [
  {
    file: FILE,
    cls: 'AttachmentProgress',
    raw: 'bg-primary',
    why: 'the bar, which holds no text',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'AttachmentDescription text at 60% opacity',
    file: FILE,
    find: 'truncate text-muted-foreground',
    replace: 'truncate text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the Attachment text turns the muted surface color',
    file: FILE,
    find: 'border bg-card text-card-foreground transition-colors',
    replace: 'border bg-card text-muted transition-colors',
    expect: 'NEW',
  },
  {
    name: 'the hovered Attachment names a surface that is not a theme token',
    file: FILE,
    find: 'has-[>a,>button]:hover:bg-muted/50',
    replace: 'has-[>a,>button]:hover:bg-brand/50',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '3f734f5bf8e3', commit: '55511186' };
