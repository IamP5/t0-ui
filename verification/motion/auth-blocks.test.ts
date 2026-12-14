// What a login and a sign-up form do with a refused value and while a request runs. The ten blocks
// write their fields and their button the same way. jsdom draws nothing and has no message for an
// empty value, so the specs of the blocks see the attributes.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/auth-blocks';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('auth-blocks', [
    'projects/registry/src/blocks/login-01/components/login-form.ts',
    'projects/registry/src/blocks/signup-04/components/signup-form.ts',
    ...['action-swap', 'button', 'card', 'field', 'input', 'label', 'separator'].map((name) => `${TREE}/${name}/${name}.ts`),
    'projects/registry/src/lib/auto-size.ts',
  ]);

const submit = (page: Page, form: string) => page.locator(`#${form} button[type="submit"]`);
/** The name of the control with focus, and the messages that show. */
const seen = (page: Page, form: string) =>
  page.evaluate(
    (form) => ({
      focus: document.activeElement?.getAttribute('name'),
      errors: [...probe.at(form).querySelectorAll<HTMLElement>('[data-slot="field-error"]:not([hidden])')].map((error) => error.textContent),
    }),
    form,
  );
/** How far each control, its label and its message are from where they rest, on the x axis. */
const shifts = (form: string) =>
  [...probe.at(form).querySelectorAll('input')].map((input) => {
    const field = input.closest('[data-slot="field"]')!;
    const x = (element: Element | null) => Math.round((element ? new DOMMatrix(getComputedStyle(element).transform).m41 + (parseFloat(getComputedStyle(element).translate) || 0) : 0) * 10) / 10;
    return [x(input), x(field.querySelector('label')), x(field.querySelector('[data-slot="field-error"]'))] as const;
  });
const fill = async (page: Page, form: string, values: Record<string, string>) => {
  for (const [name, value] of Object.entries(values)) await page.fill(`#${form} [name="${name}"]`, value);
};
const LOGIN = { email: 'hollis@example.com', password: 'correct horse' };
const SIGNUP = { ...LOGIN, 'confirm-password': LOGIN.password };

describeMotion('auth blocks', source, ({ open }) => {
  it('shakes each empty field once, says why under it, and goes to the first', async () => {
    const page = await open({ speed: 3 });
    const frames = await watch(page, shifts, () => submit(page, 'login').click(), 'login');
    for (const field of [0, 1]) {
      const control = frames.map((frame) => frame[field]![0]);
      expect(Math.min(...control)).toBeLessThan(-1);
      expect(Math.max(...control)).toBeGreaterThan(1);
      expect(control.at(-1)).toBe(0);
      expect(new Set(frames.map((frame) => `${frame[field]![1]} ${frame[field]![2]}`))).toEqual(new Set(['0 0']));
    }
    const { focus, errors } = await seen(page, 'login');
    expect(focus).toBe('email');
    expect(errors).toHaveLength(2);
    expect(errors.every((error) => error!.length > 5)).toBe(true);
    expect(await page.evaluate(() => app.sent)).toEqual([]);
  });

  it('shakes only the field that is wrong', async () => {
    const page = await open({ speed: 3 });
    await fill(page, 'login', { email: LOGIN.email });
    const frames = await watch(page, shifts, () => submit(page, 'login').click(), 'login');
    expect(new Set(frames.map((frame) => frame[0]![0]))).toEqual(new Set([0]));
    expect(Math.max(...frames.map((frame) => frame[1]![0]))).toBeGreaterThan(1);
    expect((await seen(page, 'login')).errors).toHaveLength(1);
  });

  it('cross-fades the label of the button while it waits, in a box that stays the same, and sends once', async () => {
    const page = await open({ speed: 6 });
    await fill(page, 'login', LOGIN);
    const read = () => {
      const button = document.querySelector<HTMLElement>('#login button[type="submit"]')!;
      const { width, height } = button.getBoundingClientRect();
      const shown = (state: string) => Number(getComputedStyle(button.querySelector(`[data-value="${state}"][data-slot="action-swap-item"]`)!).opacity);
      return { box: `${width} ${height}`, idle: shown('idle'), pending: shown('pending') };
    };
    const before = await page.evaluate(read);
    expect(before).toMatchObject({ idle: 1, pending: 0 });
    // Enter in a field, held down.
    const waits = await watch(page, read, async () => {
      await page.keyboard.down('Enter');
      await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
    });
    expect(waits.at(-1)).toMatchObject({ idle: 0, pending: 1 });
    expect(waits.filter(({ pending }) => pending > 0.05 && pending < 0.95).length).toBeGreaterThan(1);
    expect(new Set(waits.map(({ box }) => box))).toEqual(new Set([before.box]));
    expect(await page.evaluate(() => app.sent)).toEqual([LOGIN]);

    const back = await watch(page, read, () => page.evaluate(() => app.answer()));
    expect(back.at(-1)).toEqual(before);
    expect(page.url()).not.toContain('?');
  });

  it('shakes a refused login each time, and takes the message away when the value changes', async () => {
    const page = await open({ speed: 3 });
    await fill(page, 'login', LOGIN);
    for (const count of [1, 2]) {
      await submit(page, 'login').click();
      await page.waitForFunction((count) => app.sent.length === count, count);
      const frames = await watch(page, shifts, () => page.evaluate(() => app.answer('Wrong email or password.')), 'login');
      expect(Math.max(...frames.map((frame) => frame[1]![0]))).toBeGreaterThan(1);
      expect(new Set(frames.map((frame) => frame[0]![0]))).toEqual(new Set([0]));
      expect((await seen(page, 'login')).errors).toEqual(['Wrong email or password.']);
    }
    await page.locator('#login [name="email"]').press('x');
    await page.waitForFunction(() => !document.querySelector('#login [data-slot="field-error"]:not([hidden])'));
  });

  it('refuses a password that is repeated wrong, without a request', async () => {
    const page = await open({ speed: 3 });
    await fill(page, 'signup', { ...SIGNUP, 'confirm-password': 'correct house' });
    const frames = await watch(page, shifts, () => submit(page, 'signup').click(), 'signup');
    expect(frames[0]).toHaveLength(3);
    for (const field of [0, 1]) expect(new Set(frames.map((frame) => frame[field]![0]))).toEqual(new Set([0]));
    expect(Math.max(...frames.map((frame) => frame[2]![0]))).toBeGreaterThan(1);
    expect(await seen(page, 'signup')).toEqual({ focus: 'confirm-password', errors: ['The passwords do not match.'] });
    await fill(page, 'signup', SIGNUP);
    await submit(page, 'signup').click();
    await page.waitForFunction(() => app.sent.length === 1);
    expect(await page.evaluate(() => app.sent)).toEqual([SIGNUP]);
  });

  /** How tall the form is, and how far each button under its fields is from its top. */
  const layout = (form: string) => {
    const around = probe.at(form).firstElementChild!.getBoundingClientRect();
    const submit = probe.at(form).querySelector('button[type="submit"]')!.getBoundingClientRect();
    return [around.height, submit.top - around.top].map((value) => Math.round(value * 10) / 10) as [number, number];
  };

  it.each(['login', 'signup'])('opens the height of a message, and what is under it glides down: %s', async (form) => {
    const page = await open({ speed: 4 });
    const frames = await watch(page, layout, () => submit(page, form).click(), form);
    for (const values of [frames.map(([height]) => height), frames.map(([, top]) => top)]) {
      const way = values.at(-1)! - values[0]!;
      expect(way).toBeGreaterThan(20);
      expect(Math.max(...values.slice(1).map((value, at) => Math.abs(value - values[at]!)))).toBeLessThan(way * 0.6);
    }
  });

  it('moves the form once while a refused value is corrected, and says no more until the next submit', async () => {
    const page = await open({ speed: 3 });
    const rested = await page.evaluate(layout, 'login');
    await submit(page, 'login').click();
    await page.evaluate(() => probe.rest(() => probe.box('login').height));
    const email = page.locator('#login [name="email"]');
    const first = await watch(page, layout, () => email.press('h'), 'login');
    expect(first.length).toBeGreaterThan(4);
    expect(first.at(-1)).toEqual(rested);
    // Each of these gives the browser another message.
    const rest = await watch(page, layout, () => email.pressSequentially('ollis@example'), 'login');
    expect(rest).toEqual([rested]);
    expect((await seen(page, 'login')).errors).toEqual([]);
    await email.press('Enter');
    await page.waitForFunction(() => document.querySelector('#login [data-slot="field-error"]:not([hidden])'));
    expect((await seen(page, 'login')).errors).toHaveLength(1);
  });

  it('keeps the link beside a refused password in the color of the text', async () => {
    const page = await open();
    await submit(page, 'login').click();
    await page.waitForFunction(() => document.querySelector('#login [data-slot="field-error"]:not([hidden])'));
    const [link, text] = await page.evaluate(() => [...document.querySelectorAll('#login [data-slot="field"] a, #login [data-slot="card"]')].map((element) => getComputedStyle(element).color).reverse().slice(-2));
    expect(link).toBe(text);
  });

  it('refuses a short password with the message of the browser', async () => {
    const page = await open();
    await page.fill('#signup [name="email"]', LOGIN.email);
    for (const name of ['password', 'confirm-password']) await page.locator(`#signup [name="${name}"]`).pressSequentially('short');
    await submit(page, 'signup').click();
    await page.waitForFunction(() => document.querySelector('#signup [data-slot="field-error"]:not([hidden])'));
    expect((await seen(page, 'signup')).errors).toHaveLength(1);
    expect(await page.evaluate(() => app.sent)).toEqual([]);
  });

  it.each(['none', 'reduced'] as const)('says why and moves nothing: %s', async (motion) => {
    const page = await open({ motion });
    const frames = await watch(page, shifts, () => submit(page, 'login').click(), 'login');
    expect(new Set(frames.flat().flat())).toEqual(new Set([0]));
    expect((await seen(page, 'login')).errors).toHaveLength(2);
  });
});
