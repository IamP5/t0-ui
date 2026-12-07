import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'breadcrumb/breadcrumb.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Breadcrumb', {
      children: [
        part(FILE, 'BreadcrumbList', {
          children: [
            part(FILE, 'BreadcrumbItem', {
              children: [
                part(FILE, 'BreadcrumbLink'),
                part(FILE, 'BreadcrumbPage'),
                // The demo puts the ellipsis in a ghost icon button that opens a menu.
                part(FILE, 'BreadcrumbEllipsis'),
                BUTTON,
              ],
            }),
            part(FILE, 'BreadcrumbSeparator'),
          ],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the BreadcrumbList draws the path at 60% opacity',
    file: FILE,
    find: 'wrap-break-word text-muted-foreground',
    replace: 'wrap-break-word text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'a hovered BreadcrumbLink turns the accent color',
    file: FILE,
    find: 'ease-motion-effects hover:text-foreground',
    replace: 'ease-motion-effects hover:text-primary',
    expect: 'NEW',
  },
  {
    name: 'the BreadcrumbPage names a text color that is not a theme token',
    file: FILE,
    find: "'font-normal text-foreground'",
    replace: "'font-normal text-brand'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '4c3acbbafd38', commit: '847bd47' };
