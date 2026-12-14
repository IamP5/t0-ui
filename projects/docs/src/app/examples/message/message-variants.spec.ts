// The variant demos of the message page, as a reader sees them: each row with its side, its avatar and
// its bubbles, the header and footer, each control by role and name, and each demo usable by an agent
// through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { MessageActionsDemo } from './actions-demo';
import { MessageAttachmentDemo } from './attachment-demo';
import { MessageAvatarDemo } from './avatar-demo';
import { MessageGroupDemo } from './group-demo';
import { MessageHeaderFooterDemo } from './header-footer-demo';
import { MessageNewMessagesDemo } from './new-messages-demo';
import { MessageTypingDemo } from './typing-demo';

interface Row {
  readonly align: string;
  /** The `alt` of the avatar image, the text of one with no image, `''` for an empty slot, and `null` for a row with no slot. */
  readonly avatar: string | null;
  readonly bubbles: readonly string[];
}

const row = (align: string, avatar: string | null, ...bubbles: string[]): Row => ({ align, avatar, bubbles });

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, rows: readonly Row[], controls: readonly string[]])[] = [
  [
    'message-avatar',
    MessageAvatarDemo,
    [
      row('start', '@maxleiter', 'The build failed during dependency installation.'),
      row('end', '@shadcn', 'Can you share the exact error?'),
      row(
        'start',
        '@maxleiter',
        "Here's the error from the logs",
        'Something went wrong with the build. The libraries are not installed correctly. Try running the build again.',
      ),
    ],
    [],
  ],
  [
    'message-group',
    MessageGroupDemo,
    [
      row('start', '', 'I checked the registry addresses.'),
      row('start', '@evilrabbit', 'The component and example JSON now live under the UI registry.'),
    ],
    [],
  ],
  [
    'message-header-footer',
    MessageHeaderFooterDemo,
    [
      row('start', null, 'I already checked the logs.'),
      row('end', null, 'Send the report to the team. Ping @shadcn if you need help.'),
    ],
    [],
  ],
  [
    'message-actions',
    MessageActionsDemo,
    [
      row('start', null, 'The install failure is coming from the workspace package.'),
      row('end', null, 'Okay drop me a link. Taking a look...'),
    ],
    ['Copy', 'Good response', 'Bad response', 'Retry'],
  ],
  [
    'message-attachment',
    MessageAttachmentDemo,
    [
      row('end', null, "Here's the image. Can you add it to the PDF? Use it for the cover page."),
      row('start', null, "Done. Here's the PDF with the image added as the cover page."),
      row('end', null, 'Thanks. Looks good.'),
    ],
    ['Download sales-dashboard.pdf'],
  ],
  [
    'message-new-messages',
    MessageNewMessagesDemo,
    [row('start', null, 'Is the release out?'), row('end', null, 'Almost. The last check is running.')],
    ['Add a message'],
  ],
  [
    'message-typing',
    MessageTypingDemo,
    [row('end', null, 'Did the build pass?'), row('start', 'OL', 'Olivia is typing')],
    ['Show the reply'],
  ],
];

const text = (element: Element): string => element.textContent!.replace(/\s+/g, ' ').trim();

const drawn = (message: Element): Row => {
  const slot = message.querySelector('[data-slot=message-avatar]');
  return {
    align: message.getAttribute('data-align')!,
    avatar: slot && (slot.querySelector('img')?.getAttribute('alt') ?? text(slot)),
    bubbles: [...message.querySelectorAll('[data-slot=bubble-content]')].map(text),
  };
};

describe('message variant demos', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(DEMOS)('%s draws its rows with their side, avatar, bubbles and controls', async (_key, demo, rows, controls) => {
    const { container } = await render(demo);
    expect([...container.querySelectorAll('[data-slot=message]')].map(drawn)).toEqual(rows);
    expect(screen.queryAllByRole('button').map((button) => button.getAttribute('aria-label') ?? text(button))).toEqual(controls);
  });

  it.each(DEMOS)('%s keeps the align attribute off its rows, so no row sets text-align', async (_key, demo) => {
    const { container } = await render(demo);
    for (const message of container.querySelectorAll('[data-slot=message]')) expect(message.hasAttribute('align')).toBe(false);
  });

  it('stacks the rows of the group demo in one group', async () => {
    const { container } = await render(MessageGroupDemo);
    const group = container.querySelector('[data-slot=message-group]')!;
    expect(group.querySelectorAll(':scope > [data-slot=message]')).toHaveLength(2);
  });

  it('draws a header above the first bubble and a footer below the last in the header and footer demo', async () => {
    const { container } = await render(MessageHeaderFooterDemo);
    const [first, second] = container.querySelectorAll('[data-slot=message-content]');
    expect([...first.children].map((child) => child.getAttribute('data-slot'))).toEqual(['message-header', 'bubble']);
    expect(text(first.querySelector('[data-slot=message-header]')!)).toBe('Olivia');
    expect([...second.children].map((child) => child.getAttribute('data-slot'))).toEqual(['bubble', 'message-footer']);
    expect(text(second.querySelector('[data-slot=message-footer]')!)).toBe('Read Yesterday');
  });

  it('puts the actions of the actions demo in the footers, beside a failure status', async () => {
    const { container } = await render(MessageActionsDemo);
    const [first, second] = container.querySelectorAll('[data-slot=message-footer]');
    expect(first.querySelectorAll('button')).toHaveLength(3);
    expect(text(second)).toBe('Failed to send');
    expect(second.querySelector('button')!.getAttribute('data-size')).toBe('icon-xs');
  });

  it('draws an image and a file attachment in the attachment demo', async () => {
    const { container } = await render(MessageAttachmentDemo);
    const [image, file] = container.querySelectorAll('[data-slot=attachment]');
    expect(image.getAttribute('data-orientation')).toBe('vertical');
    expect(image.querySelector('img')!.getAttribute('alt')).toBe('Workspace');
    expect(text(file.querySelector('[data-slot=attachment-title]')!)).toBe('sales-dashboard.pdf');
  });

  it('plays the enter of a message that is added, and of none the page opens with', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    const { container } = await render(MessageNewMessagesDemo);
    const entering = () => [...container.querySelectorAll('[data-slot=message]')].map((message) => message.hasAttribute('data-starting-style'));
    expect(entering()).toEqual([false, false]);
    fireEvent.click(screen.getByRole('button', { name: 'Add a message' }));
    expect(await screen.findByText('It passed. The release is live.')).toBeTruthy();
    expect(entering()).toEqual([false, false, true]);
  });

  it('shows three dots while Olivia types, says so to a screen reader, and puts the reply in the same bubble', async () => {
    const { container } = await render(MessageTypingDemo);
    const bubble = container.querySelector('[role=status]')!;
    const dots = [...bubble.querySelectorAll<HTMLElement>('[aria-hidden=true] > .motion-pulse')];
    expect(dots.map((dot) => dot.style.getPropertyValue('--motion-index'))).toEqual(['0', '1', '2']);
    expect(text(bubble)).toBe('Olivia is typing');
    fireEvent.click(screen.getByRole('button', { name: 'Show the reply' }));
    expect(await screen.findByText('It did, on the second run.')).toBeTruthy();
    expect(container.querySelector('[role=status]')).toBe(bubble);
    expect(text(bubble)).toBe('It did, on the second run.');
    expect(bubble.querySelector('.motion-pulse')).toBe(null);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, rows, controls) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      // The bridge lists each control and each named avatar image, so a demo with neither lists nothing.
      expect(result.entries > 0).toBe(controls.length > 0 || rows.some((each) => !!each.avatar));
    } finally {
      fixture.destroy();
    }
  });
});
