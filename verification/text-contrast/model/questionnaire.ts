import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'questionnaire/questionnaire.ts';

export const roots: readonly Root[] = [
  { ...part(FILE, 'QuestionnaireProgress'), on: ANYWHERE },
  { ...part(FILE, 'QuestionnaireDescription'), on: ANYWHERE },
  {
    ...part(FILE, 'QuestionnaireChoice', {
      children: [
        // The check mark is an icon, measured here as if it were text.
        part(FILE, 'QuestionnaireChoice', { member: 'indicatorClasses' }),
        part(FILE, 'QuestionnaireChoice', { member: 'shortcutClasses' }),
        part(FILE, 'QuestionnaireChoiceDescription'),
      ],
    }),
    on: ANYWHERE,
  },
  { ...part(FILE, 'QuestionnaireInput', { member: 'fieldClasses' }), on: ANYWHERE },
  { ...part(FILE, 'QuestionnaireError'), on: ANYWHERE },
  { ...part(FILE, 'QuestionnairePrevious'), on: ANYWHERE },
  { ...part(FILE, 'QuestionnaireSkip'), on: ANYWHERE },
  { ...part(FILE, 'QuestionnaireNext'), on: ANYWHERE },
  { ...part(FILE, 'QuestionnaireSubmit'), on: ANYWHERE },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'QuestionnaireChoice',
    member: 'dotClasses',
    why: 'the dot of a checked radio, which holds no text',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the check mark of a checked choice takes the color of its box',
    file: FILE,
    find: 'group-data-checked/questionnaire-choice:text-primary-foreground',
    replace: 'group-data-checked/questionnaire-choice:text-primary',
    expect: 'NEW',
  },
  {
    name: 'the QuestionnaireDescription draws its text at 50% opacity',
    file: FILE,
    find: "override('text-sm text-pretty text-muted-foreground'",
    replace: "override('text-sm text-pretty text-muted-foreground/50'",
    expect: 'NEW',
  },
  {
    name: 'the QuestionnaireError names a text color that is not a theme token',
    file: FILE,
    find: "override('mt-2 text-sm text-destructive'",
    replace: "override('mt-2 text-sm text-brand'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '9e9e2ba16b17', commit: '2f767e5' };
