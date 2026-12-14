import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'tabs/tabs.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'TabsList', {
      children: [
        part(FILE, 'TabsTab', {
          // The default indicator is a pill behind the selected tab. The line indicator is a
          // 2px bar beside the text, so it is not under it.
          under: [
            {
              when: 'data-[selected]',
              cls: 'TabsList',
              member: 'indicatorClasses',
              only: 'variant=default',
            },
          ],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'an unselected TabsTab label at 50% opacity, down from 60%',
    file: FILE,
    find: 'whitespace-nowrap text-foreground/60 ',
    replace: 'whitespace-nowrap text-foreground/50 ',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '2bf0ca621738', commit: '78aae6ae' };
