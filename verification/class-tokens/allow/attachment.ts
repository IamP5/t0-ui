import type { Allow, Mutation } from '../model';

const FILE = 'projects/registry/src/ui/attachment/attachment.ts';

const SHIMMER =
  "shadcn's class for the title of an attachment that is uploading or processing. The `shimmer` utility is not in this repo's stylesheets yet, so the token compiles to nothing until it is added. Remove this entry then.";

export const allow: readonly Allow[] = [
  { file: FILE, token: 'group-data-[state=processing]/attachment:shimmer', why: SHIMMER },
  { file: FILE, token: 'group-data-[state=uploading]/attachment:shimmer', why: SHIMMER },
  {
    file: FILE,
    token: 'scroll-fade-x',
    why: "shadcn's class that fades the two ends of a scrolling AttachmentGroup. The `scroll-fade-x` utility is not in this repo's stylesheets yet, so the token compiles to nothing until it is added. Remove this entry then.",
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the class that stacks a vertical Attachment is a token that compiles to nothing',
    file: FILE,
    find: "vertical: 'w-24 flex-col has-",
    replace: "vertical: 'w-24 flex-column has-",
  },
  {
    name: 'the AttachmentDescription text names a color the theme does not have',
    file: FILE,
    find: 'truncate text-xs text-muted-foreground group-data-',
    replace: 'truncate text-xs text-muted-foregound group-data-',
  },
];
