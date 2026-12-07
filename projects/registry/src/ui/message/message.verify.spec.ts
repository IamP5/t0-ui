// K3 for message. Property: for every combination of align and user class, the Message carries a
// data-align that matches its input and the `group/message` name, every part has its data-slot,
// and each part carries the classes that read the Message's side or what the Message holds.
// Harm when it breaks: a message of the person writing drawn on the other speaker's side, with its
// bubbles and its footer at the wrong edge, or an avatar that no longer lines up with the bubble.
import { attrs, forkPart, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
  type MessageAlign,
} from './message';

const imports = [MessageGroup, Message, MessageAvatar, MessageContent, MessageHeader, MessageFooter];

// `allOf` stops compiling when the union gains or loses a value, so the product stays full.
const axes = {
  align: [undefined, ...allOf<MessageAlign>()(['start', 'end'])],
  userClass: [undefined, 'gap-9 px-9'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ align, userClass }: Inputs) => {
  const user = attrs({ class: userClass });
  return `
    <div t0MessageGroup ${user}>
      <div t0Message ${attrs({ align })} ${user}>
        <div t0MessageAvatar role="img" aria-label="Rabbit" ${user}>R</div>
        <div t0MessageContent ${user}>
          <div t0MessageHeader ${user}>Oliver</div>
          <p>It is 4:55 PM. On a Friday.</p>
          <div t0MessageFooter ${user}>Delivered</div>
        </div>
      </div>
    </div>`;
};

const caption = (userClass: string | undefined) => ({
  classes: [
    'flex',
    'max-w-full',
    'min-w-0',
    'items-center',
    'text-xs',
    'font-medium',
    'text-muted-foreground',
    ...(userClass ? ['px-9'] : ['px-3', 'group-has-data-[variant=ghost]/message:px-0']),
  ],
  absent: userClass ? ['px-3', 'group-has-data-[variant=ghost]/message:px-0'] : [],
});

const parts = ({ align = 'start', userClass }: Inputs): PartContract[] => [
  {
    part: 'MessageGroup',
    selector: '[t0MessageGroup]',
    slot: 'message-group',
    classes: ['flex', 'min-w-0', 'flex-col', userClass ? 'gap-9' : 'gap-2'],
    absent: userClass ? ['gap-2'] : [],
  },
  {
    part: 'Message',
    selector: '[t0Message]',
    slot: 'message',
    attributes: { 'data-align': align },
    classes: [
      'group/message',
      'relative',
      'flex',
      'w-full',
      'min-w-0',
      'text-sm',
      'data-[align=end]:flex-row-reverse',
      userClass ? 'gap-9' : 'gap-2',
    ],
    absent: userClass ? ['gap-2'] : [],
  },
  {
    part: 'MessageAvatar',
    selector: '[t0MessageAvatar]',
    role: 'img',
    name: 'Rabbit',
    slot: 'message-avatar',
    classes: [
      'flex',
      'w-fit',
      'shrink-0',
      'items-center',
      'justify-center',
      'self-end',
      'overflow-hidden',
      'rounded-full',
      'bg-muted',
      'group-has-data-[slot=message-footer]/message:-translate-y-8',
      'min-w-8',
      ...(userClass ? ['px-9'] : []),
    ],
  },
  {
    part: 'MessageContent',
    selector: '[t0MessageContent]',
    slot: 'message-content',
    classes: [
      'flex',
      'w-full',
      'min-w-0',
      'flex-col',
      'wrap-break-word',
      'group-data-[align=end]/message:*:data-slot:self-end',
      userClass ? 'gap-9' : 'gap-2.5',
    ],
    absent: userClass ? ['gap-2.5'] : [],
  },
  { part: 'MessageHeader', selector: '[t0MessageHeader]', slot: 'message-header', ...caption(userClass) },
  {
    part: 'MessageFooter',
    selector: '[t0MessageFooter]',
    slot: 'message-footer',
    classes: [...caption(userClass).classes, 'group-data-[align=end]/message:justify-end'],
    absent: caption(userClass).absent,
  },
];

const check = (list: readonly unknown[]) =>
  checkVariants({ component: 'message', axes, imports: list, template, parts });

describe('Message rules', () => {
  it('K3: holds its contract for every combination of align and user class', async ({ task }) => {
    holds(task, await check(imports));
  });

  it('catches a broken side: a Message that does not write `data-align`', async ({ task }) => {
    const Broken = forkPart(Message, withHost('[attr.data-align]', undefined));
    catches(task, await check(swap(imports, Message, Broken)), /align=end, .*data-align is null, expected "end"/);
  });

  it('catches a broken slot: a MessageFooter that does not write the `data-slot` the avatar reads', async ({ task }) => {
    const Broken = forkPart(MessageFooter, withHost('data-slot', undefined));
    catches(task, await check(swap(imports, MessageFooter, Broken)), /MessageFooter .*data-slot/);
  });

  it('catches a broken class binding: a MessageContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(MessageContent, withHost('[class]', undefined));
    catches(
      task,
      await check(swap(imports, MessageContent, Broken)),
      /MessageContent \[align=end, .*lacks the class group-data-\[align=end\]\/message:\*:data-slot:self-end/,
    );
  });
});
