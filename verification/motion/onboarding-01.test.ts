// The onboarding-01 block in a browser: where its button is while an error opens, and an address that is
// pasted over a wrong one. The spec of the block covers the rest.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import { watch } from './hand';

const BLOCK = 'projects/registry/src/blocks/onboarding-01';
const UI = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('onboarding-01', [
    `${BLOCK}/index.ts`,
    `${BLOCK}/components`,
    ...['button', 'card', 'chip-group', 'field', 'input', 'label', 'stepper', 'tag-input'].map((name) => `${UI}/${name}/${name}.ts`),
  ]);

describeMotion('onboarding-01', source, ({ open }) => {
  it('keeps the button in place and whole while the error of the name opens', async () => {
    const page = await open({ speed: 4, viewport: { width: 560, height: 640 } });
    const places = await watch(
      page,
      () => {
        const button = document.querySelector<HTMLElement>('form:not([hidden]) button[type=submit]')!.getBoundingClientRect();
        return [Math.round(button.top), Math.round(button.height)];
      },
      () => page.getByRole('button', { name: /^Continue/ }).click(),
    );
    await page.getByText('Enter your name.').waitFor();
    expect(await page.getByText('This is the only required answer.').isVisible()).toBe(false);
    expect(places.filter(([top]) => Math.abs(top! - places[0]![0]!) > 1)).toEqual([]);
  });

  it('drops the error of an address with a paste over the text', async () => {
    const page = await open();
    const on = async (name: RegExp) => {
      await page.evaluate(() => probe.wait(600)); // The second click of a double click does nothing.
      await page.getByRole('button', { name }).click();
    };
    await page.getByRole('textbox', { name: 'Full name' }).fill('Ada');
    await on(/^Continue/);
    await page.getByText('What do you want to do first?').waitFor();
    await on(/^Continue/);
    const field = page.getByRole('textbox', { name: 'Email addresses' });
    await field.click();
    await page.keyboard.type('grace');
    await on(/^Finish/);
    const error = page.getByText('Enter a full email address.');
    await error.waitFor();
    await field.evaluate((field) => {
      getSelection()!.selectAllChildren(field);
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', 'grace@example.com');
      field.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
    });
    await error.waitFor({ state: 'hidden' });
    expect(await field.getAttribute('aria-invalid')).not.toBe('true');
  });
});
