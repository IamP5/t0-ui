import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { TypesetPage } from './typeset-page';

async function open() {
  const fixture = TestBed.createComponent(TypesetPage);
  const page: HTMLElement = fixture.nativeElement;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  const picker = (label: string) =>
    [...page.querySelectorAll<HTMLButtonElement>('docs-typeset-picker [data-slot=menu-trigger]')].find((b) =>
      b.textContent!.trim().startsWith(label),
    )!;
  const choose = async (label: string, option: string) => {
    picker(label).click();
    await settle();
    const item = [...page.querySelectorAll<HTMLElement>('[role=menuitemradio]')].find(
      (el) => el.textContent!.trim() === option,
    )!;
    item.click();
    await settle();
  };
  const css = () => page.querySelector('figure')!.textContent!;
  const article = () => page.querySelector<HTMLElement>('article.typeset')!;
  return { fixture, page, picker, choose, css, article };
}

describe('/typeset', () => {
  it('lays out the customizer, the preview and the docs panel inside [data-slot=designer]', async () => {
    const { page } = await open();
    const designer = page.querySelector('[data-slot=designer]')!;
    expect(designer).toBeTruthy();
    expect(page.querySelector('h1')!.textContent).toBe('Typeset');
    expect([...designer.querySelectorAll(':scope > section')].map((s) => s.getAttribute('aria-labelledby'))).toEqual([
      'sample-heading',
      'typeset-settings',
    ]);
    expect(
      [...page.querySelectorAll('docs-typeset-picker [data-slot=menu-trigger] .text-xs')].map((label) =>
        label.textContent!.trim(),
      ),
    ).toEqual(['Measure', 'Preset', 'Size', 'Leading', 'Flow']);
  });

  it('shows the current value on each picker', async () => {
    const { picker } = await open();
    expect(picker('Measure').textContent).toContain('Full width');
    expect(picker('Preset').textContent).toContain('Docs');
    expect(picker('Size').textContent).toContain('15px');
    expect(picker('Leading').textContent).toContain('Regular (1.75)');
    expect(picker('Flow').textContent).toContain('Regular (1.25em)');
  });

  it('applies a preset to the sample and to the CSS', async () => {
    const { choose, css, article, picker } = await open();
    await choose('Preset', 'Chat');
    expect(picker('Preset').textContent).toContain('Chat');
    expect(css()).toContain('--typeset-leading: 1.6;');
    expect(article().style.getPropertyValue('--typeset-leading')).toBe('1.6');
  });

  it('marks the preset Custom once a rhythm value leaves it, and adds a measure on request', async () => {
    const { choose, css, article, picker } = await open();
    await choose('Flow', 'Airy (2em)');
    expect(picker('Preset').textContent).toContain('Custom');
    expect(css()).toContain('--typeset-flow: 2em;');

    await choose('Measure', '60 characters');
    expect(css()).toContain('--typeset-measure: 28em;');
    expect(article().style.getPropertyValue('--typeset-measure')).toBe('28em');

    await choose('Measure', 'Full width');
    expect(css()).not.toContain('--typeset-measure');
  });
});
