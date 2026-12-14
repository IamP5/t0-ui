// The chat-01 block with real keys, a real layout and real focus: the list at the caret, the enter of a sent
// message and where the view takes it, the answer that writes below it, and the button that sends and stops.
// The spec of the block covers the rest.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/chat-01';

declare const app: App;

const BLOCK = 'projects/registry/src/blocks/chat-01';
const UI = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('chat-01', [
    ...['index.ts', 'components/chat.ts', 'components/chat-composer.ts'].map((file) => `${BLOCK}/${file}`),
    ...['bubble', 'button', 'card', 'empty', 'input', 'input-group', 'mention-input', 'message', 'message-scroller', 'textarea'].map((name) => `${UI}/${name}/${name}.ts`),
  ]);

const field = (page: Page) => page.getByRole('textbox', { name: 'Message' });
/** The text of each row. The dots count as an empty one. */
const rows = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-slot=message-scroller-item]')].map((row) => row.querySelector('[data-slot=bubble-content]')?.textContent?.replace('Writing an answer', '').trim() ?? ''),
  );
const count = (page: Page, rows: number) => page.waitForFunction((rows) => document.querySelectorAll('[data-slot=message-scroller-item]').length === rows, rows);
const busy = (page: Page, busy: boolean) => page.waitForFunction((busy) => document.querySelector('[role=log]')?.getAttribute('aria-busy') === busy, String(busy));
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.localName);
/** Where the view is, and where the row at `index` is under its top edge. */
const place = (page: Page, index: number) =>
  page.evaluate(async (index) => {
    const view = document.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]')!;
    const top = await probe.rest(() => Math.round(view.scrollTop));
    const row = document.querySelectorAll('[data-slot=message-scroller-item]')[index]!;
    return { scrolled: top.at(-1)!, under: Math.round(row.getBoundingClientRect().top - view.getBoundingClientRect().top), room: view.scrollHeight - view.clientHeight - view.scrollTop };
  }, index);
/** The opacity and the distance below its place of the fifth row, the first one a test sends. -1 while it is not there. */
const entering = () => {
  const row = document.querySelectorAll('[data-slot=message-scroller-item]')[4];
  if (!row) return -1;
  const style = getComputedStyle(row);
  return Math.round(Number(style.opacity) * 100) + Math.round(new DOMMatrix(style.transform).m42) * 1000;
};
const opacity = (value: number) => ((value % 1000) + 1000) % 1000;
const below = (value: number) => Math.round((value - opacity(value)) / 1000);

describeMotion('chat-01', source, ({ open, engine }) => {
  // WebKit on macOS takes Tab to fields alone, and Alt+Tab to every control.
  const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab';

  it('opens at the end of the saved messages, and none of them enters', async () => {
    const page = await open({ speed: 6, viewport: { width: 900, height: 480 } });
    const seen = await page.evaluate(() => {
      const view = document.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]')!;
      const items = [...document.querySelectorAll('[data-slot=message-scroller-item]')];
      return {
        rows: items.length,
        faint: items.filter((row) => getComputedStyle(row).opacity !== '1' || row.hasAttribute('data-starting-style')).length,
        scrolled: view.scrollTop > 0,
        // What is left to scroll is under the 8 px that the scroller counts as its end. WebKit leaves 2.
        atEnd: view.scrollHeight - view.clientHeight - view.scrollTop < 8,
      };
    });
    expect(seen).toEqual({ rows: 4, faint: 0, scrolled: true, atEnd: true });
  });

  it('writes the person on Enter while the list is open, and sends on the next Enter', async () => {
    // As high as the frame of the blocks page, where a list below the caret would leave the card.
    const page = await open({ viewport: { width: 1280, height: 720 } });
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('Tell @');
    await page.waitForFunction(() => document.querySelectorAll('[role=option]').length === 4);
    // The list is at the caret, inside the window, and above its line: below it are the buttons and the edge of the card.
    const list = await page.evaluate(async () => {
      await probe.rest(() => Math.round(document.querySelector('[role=listbox]')!.getBoundingClientRect().top));
      const box = document.querySelector('[role=listbox]')!.getBoundingClientRect();
      const text = document.querySelector('textarea')!.getBoundingClientRect();
      return {
        inside: box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth,
        near: Math.abs(box.left - text.left) < 120,
        above: box.bottom <= document.querySelector('[aria-label="Mention someone"]')!.getBoundingClientRect().top && box.top < text.top,
      };
    });
    expect(list).toEqual({ inside: true, near: true, above: true });
    await page.keyboard.type('Le');
    await page.waitForFunction(() => document.querySelectorAll('[role=option]').length === 1);
    // The key stays down after it chose the person. It sends nothing until it is pressed again.
    await page.keyboard.down('Enter');
    await page.waitForFunction(() => document.querySelector('textarea')!.value === 'Tell @Leo Martin ');
    await page.waitForFunction(() => !document.querySelector('[data-slot=trigger-menu-content][data-open]'));
    for (let repeat = 0; repeat < 5; repeat++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await page.evaluate(() => probe.wait(100));
    expect(await page.evaluate(() => document.querySelector('textarea')!.value)).toBe('Tell @Leo Martin ');
    expect(await rows(page)).toHaveLength(4);
    await page.waitForFunction(() => !document.querySelector('[data-slot=trigger-menu-content][data-open]'));
    await page.keyboard.type('now');
    await page.keyboard.press('Enter');
    await count(page, 6);
    expect((await rows(page)).slice(4)).toEqual(['Tell @Leo Martin now', '']);
    expect(await page.evaluate(() => [...document.querySelectorAll('[data-slot=bubble-content] .font-semibold')].at(-1)?.textContent)).toBe('@Leo Martin');
    expect(await focused(page)).toBe('Message');
  });

  it('sends on Enter while the list says that it found no one', async () => {
    const page = await open();
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('Meet me @5pm');
    await page.waitForFunction(() => document.querySelector('[data-slot=trigger-menu-content][data-open] [data-slot=trigger-menu-empty][data-empty]'));
    expect(await page.evaluate(() => document.querySelectorAll('[role=option]').length)).toBe(0);
    await page.keyboard.press('Enter');
    await count(page, 6);
    expect((await rows(page))[4]).toBe('Meet me @5pm');
    expect(await page.evaluate(() => document.querySelector('textarea')!.value)).toBe('');
  });

  it('writes the mention after what is selected, and after the word the caret is in', async () => {
    const page = await open();
    const select = (text: string, from: number, to: number) =>
      page.evaluate(
        ([text, from, to]) => {
          const field = document.querySelector('textarea')!;
          field.setSelectionRange(0, field.value.length);
          document.execCommand('insertText', false, text);
          field.setSelectionRange(from, to);
        },
        [text, from, to] as const,
      );
    const value = () => page.evaluate(() => document.querySelector('textarea')!.value);
    const options = (count: number) => page.waitForFunction((count) => document.querySelectorAll('[role=option]').length === count, count);
    await field(page).click();
    await select('one two', 4, 7);
    await page.getByRole('button', { name: 'Mention someone' }).click();
    await options(4);
    expect(await value()).toBe('one two @');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[data-slot=trigger-menu-content][data-open]'));

    await select('Hello world', 8, 8);
    await page.getByRole('button', { name: 'Mention someone' }).click();
    await options(4);
    expect(await value()).toBe('Hello world @');
    await page.keyboard.type('May');
    await options(1);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('textarea')!.value === 'Hello world @Maya Chen ');
  });

  it('lets a sent message rise into its place at the top of the view, and writes the answer below it', async () => {
    const page = await open({ speed: 6 });
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('When did it ship?');
    const seen = (await watch(page, entering, () => page.keyboard.press('Enter'))).filter((value) => value !== -1);
    expect(seen.filter((value) => opacity(value) > 0 && opacity(value) < 100).length).toBeGreaterThan(2);
    expect(seen.filter((value) => below(value) > 0).length).toBeGreaterThan(2);
    expect([opacity(seen.at(-1)!), below(seen.at(-1)!)]).toEqual([100, 0]);

    // It sits under the gap that parts it from the answer before it, and nothing of that answer shows, which the
    // edge would cut through a line. The dots are below, with room for the answer.
    await count(page, 6);
    const sent = await place(page, 4);
    expect(sent.under).toBeGreaterThanOrEqual(12);
    expect(sent.under).toBeLessThanOrEqual(20);
    expect(await page.evaluate(() => (document.querySelectorAll('[data-slot=message-scroller-item]')[3]!.getBoundingClientRect().bottom <= document.querySelector('[data-slot=scroll-area-viewport]')!.getBoundingClientRect().top))).toBe(true);
    expect(await page.evaluate(() => document.querySelectorAll('[role=log] .motion-pulse').length)).toBe(3);

    await page.evaluate(() => app.say('It shipped on Tuesday. '));
    await page.waitForFunction(() => !document.querySelector('[role=log] .motion-pulse'));
    expect((await rows(page)).at(-1)).toBe('It shipped on Tuesday.');
    // The answer fills the room under the message, so nothing moves.
    expect((await place(page, 4)).scrolled).toBe(sent.scrolled);
    // A long one fills the view, which then follows its end.
    await page.evaluate(() => {
      app.say('It has three changes, and two bug fixes in checkout came with it. '.repeat(40));
      app.end();
    });
    await busy(page, false);
    const end = await place(page, 5);
    expect(end.scrolled).toBeGreaterThan(sent.scrolled);
    expect(Math.round(end.room)).toBe(0);
  });

  it('keeps the button that scrolls to the end hidden while the view takes a sent message up', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('When did it ship?');
    const seen = await watch(
      page,
      () => {
        const view = document.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]')!;
        return { button: Math.round(Number(getComputedStyle(document.querySelector('button[data-direction=end]')!).opacity) * 100), scrolled: Math.round(view.scrollTop) };
      },
      async () => {
        await page.keyboard.press('Enter');
        await count(page, 6);
      },
    );
    expect(seen.at(-1)!.scrolled).toBeGreaterThan(seen[0]!.scrolled);
    expect(seen.filter(({ button }) => button > 0)).toEqual([]);
    // It is there for a reader who scrolled away from the end.
    await page.evaluate(() => (document.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]')!.scrollTop = 0));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('button[data-direction=end]')!).opacity === '1');
  });

  it.each([
    ['at level none', { motion: 'none' }],
    ['at speed 0', { speed: 0 }],
  ] as const)('puts a sent message in its place at once %s', async (_title, options) => {
    const page = await open(options);
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('When did it ship?');
    const seen = (await watch(page, entering, () => page.keyboard.press('Enter'))).filter((value) => value !== -1);
    expect(seen).toEqual([100]);
  });

  it('fades a sent message in without moving it under reduced motion', async () => {
    const page = await open({ system: 'reduce', speed: 6 });
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('When did it ship?');
    const seen = (await watch(page, entering, () => page.keyboard.press('Enter'))).filter((value) => value !== -1);
    expect(seen.filter((value) => below(value) !== 0)).toEqual([]);
    expect(seen.filter((value) => opacity(value) > 0 && opacity(value) < 100).length).toBeGreaterThan(2);
    expect(opacity(seen.at(-1)!)).toBe(100);
  });

  it('sends once while Enter stays down on the send button, and stops once and sends no draft while it stays down on Stop', async () => {
    const page = await open();
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('When did it ship?');
    await page.keyboard.press(tab);
    await page.keyboard.press(tab);
    expect(await focused(page)).toBe('Send');
    await page.keyboard.down('Enter');
    for (let repeat = 0; repeat < 5; repeat++) await page.keyboard.down('Enter');
    await count(page, 6);
    await page.evaluate(() => app.say('It shipped '));
    await page.waitForFunction(() => !document.querySelector('[role=log] .motion-pulse'));
    for (let repeat = 0; repeat < 5; repeat++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(await page.evaluate(() => document.querySelector('[role=log]')!.getAttribute('aria-busy'))).toBe('true');
    expect(await rows(page)).toHaveLength(6);
    // The send moved the focus to the field. The way back to the button is two keys.
    expect(await focused(page)).toBe('Message');
    await page.keyboard.type('And then?');
    await page.keyboard.press(tab);
    await page.keyboard.press(tab);
    expect(await focused(page)).toBe('Stop');
    await page.keyboard.down('Enter');
    await busy(page, false);
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Send');
    // The button sends again now, and the key is still down.
    for (let repeat = 0; repeat < 5; repeat++) await page.keyboard.down('Enter');
    await page.evaluate(() => app.say('on Tuesday.'));
    await page.evaluate(() => probe.wait(100));
    await page.keyboard.up('Enter');
    expect(await page.evaluate(() => document.querySelector('[data-slot=message-footer]')?.textContent)).toBe('Stopped');
    expect(await rows(page)).toHaveLength(6);
    expect((await rows(page)).at(-1)).toBe('It shipped');
    expect(await page.evaluate(() => document.querySelector('textarea')!.value)).toBe('And then?');
  });

  it('does not stop the answer with the second click of a double click on the send button', async () => {
    const page = await open();
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('When did it ship?');
    const box = (await page.getByRole('button', { name: 'Send' }).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    // A person takes longer for the second click than the page takes to draw Stop.
    await page.getByRole('button', { name: 'Stop' }).waitFor();
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    await count(page, 6);
    await page.evaluate(() => probe.wait(100));
    expect(await page.evaluate(() => document.querySelector('[role=log]')!.getAttribute('aria-busy'))).toBe('true');
    expect(await page.evaluate(() => document.querySelector('[data-slot=message-footer]'))).toBeNull();
    // A key is no click, so it stops at any time.
    await page.getByRole('button', { name: 'Stop' }).focus();
    await page.keyboard.press('Enter');
    await busy(page, false);
  });

  it('stops with a click on the button right after Enter sent', async () => {
    const page = await open();
    await page.evaluate(() => app.script());
    await field(page).click();
    await page.keyboard.type('When did it ship?');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Stop' }).click();
    await busy(page, false);
    expect(await page.evaluate(() => document.querySelector('[data-slot=message-footer]')?.textContent)).toBe('Stopped');
  });

  it('opens the list once while Enter stays down on the mention button, with the focus in the field', async () => {
    const page = await open();
    await field(page).click();
    await page.keyboard.type('Ask');
    await page.keyboard.press(tab);
    expect(await focused(page)).toBe('Mention someone');
    await page.keyboard.down('Enter');
    for (let repeat = 0; repeat < 5; repeat++) await page.keyboard.down('Enter');
    await page.waitForFunction(() => document.querySelectorAll('[role=option]').length === 4);
    await page.keyboard.up('Enter');
    expect(await page.evaluate(() => document.querySelector('textarea')!.value)).toBe('Ask @');
    expect(await focused(page)).toBe('Message');
  });

  it('starts a new chat with the keyboard, and answers a suggestion from its saved list', async () => {
    const page = await open();
    await page.getByRole('button', { name: 'New chat' }).focus();
    await page.keyboard.down('Enter');
    await page.waitForFunction(() => !document.querySelector('[role=log]'));
    expect(await focused(page)).toBe('Message');
    // The key is still down, and the focus is in the field now. It writes no line there.
    for (let repeat = 0; repeat < 5; repeat++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(await page.evaluate(() => document.querySelector('textarea')!.value)).toBe('');
    await page.getByRole('button', { name: 'Draft a reply to a customer' }).focus();
    await page.keyboard.down('Enter');
    await count(page, 2);
    for (let repeat = 0; repeat < 5; repeat++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(await focused(page)).toBe('Message');
    expect(await page.evaluate(() => document.querySelector('textarea')!.value)).toBe('');
    await busy(page, false);
    const [asked, answer] = await rows(page);
    expect(asked).toBe('Draft a reply to a customer');
    expect(answer).toMatch(/^Here is a short version\. .* blocks the next one\.$/);
  });

  it('fades the empty chat in after New chat, and draws it at once at level none', async () => {
    const emptiness = () => {
      const empty = document.querySelector('[data-slot=empty]');
      return empty ? Math.round(Number(getComputedStyle(empty).opacity) * 100) : -1;
    };
    const page = await open({ speed: 6 });
    const seen = (await watch(page, emptiness, () => page.getByRole('button', { name: 'New chat' }).click())).filter((value) => value !== -1);
    expect(seen.filter((value) => value > 0 && value < 100).length).toBeGreaterThan(2);
    expect(seen.at(-1)).toBe(100);
    expect(await focused(page)).toBe('Message');

    const still = await open({ motion: 'none' });
    expect((await watch(still, emptiness, () => still.getByRole('button', { name: 'New chat' }).click())).filter((value) => value !== -1)).toEqual([100]);
  });

  it('is as high as the window, and no higher than a box that has a height', async () => {
    const page = await open({ viewport: { width: 900, height: 700 } });
    const seen = () =>
      page.evaluate(() => ({
        block: Math.round(document.querySelector('t0-chat-01')!.getBoundingClientRect().height),
        field: Math.round(document.querySelector('textarea')!.getBoundingClientRect().bottom),
      }));
    expect((await seen()).block).toBe(700);
    // A preview frame is lower than the window. The field must not be under its edge.
    await page.evaluate(() => app.box.set('420px'));
    await page.waitForFunction(() => Math.round(document.querySelector('t0-chat-01')!.getBoundingClientRect().height) === 420);
    expect((await seen()).field).toBeLessThan(420);
  });

  it('is as wide as a phone, with every control in it', async () => {
    const page = await open({ viewport: { width: 375, height: 700 } });
    const seen = () =>
      page.evaluate(() => ({
        page: document.documentElement.scrollWidth - innerWidth,
        outside: [...document.querySelectorAll('button, textarea')].filter((control) => {
          const box = control.getBoundingClientRect();
          return box.width > 0 && (box.left < 0 || box.right > innerWidth || box.bottom > innerHeight);
        }).length,
      }));
    expect(await seen()).toEqual({ page: 0, outside: 0 });
    await page.getByRole('button', { name: 'New chat' }).click();
    await page.waitForFunction(() => !document.querySelector('[role=log]'));
    expect(await seen()).toEqual({ page: 0, outside: 0 });
  });
});
