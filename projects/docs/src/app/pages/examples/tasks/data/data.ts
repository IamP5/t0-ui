import {
  LucideArrowDown,
  LucideArrowRight,
  LucideArrowUp,
  LucideCircle,
  LucideCircleCheckBig,
  LucideCircleOff,
  LucideCircleQuestionMark,
  LucideTimer,
  type LucideIcon,
} from '@lucide/angular';

export interface Option {
  value: string;
  label: string;
  icon?: LucideIcon;
}

export const labels: Option[] = [
  {
    value: 'bug',
    label: 'Bug',
  },
  {
    value: 'feature',
    label: 'Feature',
  },
  {
    value: 'documentation',
    label: 'Documentation',
  },
];

// lucide-react's HelpCircle and CheckCircle are the old names of CircleQuestionMark and CircleCheckBig.
export const statuses: Option[] = [
  {
    value: 'backlog',
    label: 'Backlog',
    icon: LucideCircleQuestionMark,
  },
  {
    value: 'todo',
    label: 'Todo',
    icon: LucideCircle,
  },
  {
    value: 'in progress',
    label: 'In Progress',
    icon: LucideTimer,
  },
  {
    value: 'done',
    label: 'Done',
    icon: LucideCircleCheckBig,
  },
  {
    value: 'canceled',
    label: 'Canceled',
    icon: LucideCircleOff,
  },
];

export const priorities: Option[] = [
  {
    label: 'Low',
    value: 'low',
    icon: LucideArrowDown,
  },
  {
    label: 'Medium',
    value: 'medium',
    icon: LucideArrowRight,
  },
  {
    label: 'High',
    value: 'high',
    icon: LucideArrowUp,
  },
];
