// The preview frame as a reader and an agent meet it. K3 property: for every combination of align,
// chromeless, code, preview class and frame class, the frame, the preview area and the code strip
// carry the attributes and classes upstream's ComponentPreviewTabs gives them, and a consumer's
// class replaces the frame's own. Harm when it breaks: an example drawn at the wrong height or
// against the wrong edge, or a whole source file drawn where three lines belong.
import '../../../testing/jsdom';
import { Directive } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge, type AgentReadyMeta } from '../../../../../registry/testing/agent';
import { attrs, forkPart, swap, withHost, withTemplate } from '../../../../../registry/testing/mount';
import { catches, holds } from '../../../../../registry/testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../../../registry/testing/variants';
import { plainCode } from '../code/plain-code';
import { ComponentPreview } from './component-preview';
import { ComponentPreviewTabs } from './component-preview-tabs';

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

const SOURCE = Array.from({ length: 12 }, (_, index) => `line ${index + 1}`).join('\n');

// A template cannot hold an object, so the fixture reads the code from this.
@Directive({ selector: '[sample]', exportAs: 'sample' })
class Sample {
  readonly code = plainCode(SOURCE, 'ts');
}

const axes = {
  align: [undefined, 'center', 'start', 'end'],
  chromeless: [undefined, true],
  code: [false, true],
  previewClass: [undefined, 'h-96'],
  userClass: [undefined, 'mb-0'],
} as const;
type Inputs = Combination<typeof axes>;

const imports = [ComponentPreviewTabs, Sample];

const template = ({ align, chromeless, code, previewClass, userClass }: Inputs) => `
  <ng-container sample #sample="sample" />
  <div docsComponentPreviewTabs label="sample" ${attrs({ align, chromeless, previewClass, class: userClass })} ${code ? '[code]="sample.code"' : ''}>
    <p>Example</p>
  </div>`;

const parts = ({ align = 'center', chromeless, code, previewClass, userClass }: Inputs): PartContract[] => [
  {
    part: 'frame',
    selector: '[docsComponentPreviewTabs]',
    slot: 'component-preview',
    attributes: { 'data-not-typeset': '' },
    classes: ['relative', 'mt-4', 'flex', 'flex-col', 'overflow-hidden', 'rounded-2xl', 'border', userClass ?? 'mb-12'],
    absent: userClass ? ['mb-12'] : [],
  },
  {
    part: 'preview area',
    selector: '[data-slot="preview"][dir="ltr"] > div',
    attributes: { 'data-align': align, 'data-chromeless': String(chromeless ?? false) },
    classes: [
      'flex',
      'w-full',
      'justify-center',
      'p-10',
      'data-[align=center]:items-center',
      'data-[align=start]:items-start',
      'data-[align=end]:items-start',
      'sm:data-[align=end]:items-end',
      'data-[chromeless=true]:p-0',
      ...(previewClass ? [previewClass] : ['h-72', 'data-[chromeless=true]:h-auto']),
    ],
    // A consumer's height holds in every state, the chromeless one included.
    absent: previewClass ? ['h-72', 'data-[chromeless=true]:h-auto'] : [],
  },
  code
    ? { part: 'code strip', selector: '[data-slot="code"]', attributes: { 'data-mobile-code-visible': 'false' }, classes: ['overflow-hidden', '[&_pre]:max-h-72'] }
    : { part: 'code strip', selector: '[data-slot="code"]', count: 0 },
  { part: 'collapsed lines', selector: '[data-slot="code"] [data-line]', count: code ? 3 : 0 },
  code
    ? { part: 'View Code', selector: '[data-slot="code"] button[t0Button]', role: 'button', name: 'View Code of sample', slot: 'button', attributes: { 'data-variant': 'outline', type: 'button' } }
    : { part: 'View Code', selector: '[data-slot="code"] button[t0Button]', count: 0 },
];

const check = (use: readonly unknown[] = imports) => checkVariants({ component: 'component-preview', axes, imports: use, template, parts });
const broken = (rewrite: (template: string) => string) => swap(imports, ComponentPreviewTabs, forkPart(ComponentPreviewTabs, withTemplate(rewrite)));

describe('ComponentPreviewTabs rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check());
  });

  it('catches a broken class binding: a frame that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ComponentPreviewTabs, withHost('[class]', undefined));
    catches(task, await check(swap(imports, ComponentPreviewTabs, Broken)), /frame \[align=unset, .*lacks the class rounded-2xl/);
  });

  it('catches a broken align option: a preview area that does not write `data-align`', async ({ task }) => {
    catches(task, await check(broken((html) => html.replace('[attr.data-align]="align()"', ''))), /preview area \[align=end, .*data-align is null, expected "end"/);
  });

  it('catches a broken chromeless option: a preview area that does not write `data-chromeless`', async ({ task }) => {
    catches(task, await check(broken((html) => html.replace('[attr.data-chromeless]="chromeless()"', ''))), /chromeless=true, .*data-chromeless is null, expected "true"/);
  });

  it('catches a broken collapsed view: a strip that draws the whole source', async ({ task }) => {
    catches(task, await check(broken((html) => html.replace('[maxLines]="3"', ''))), /collapsed lines \[.*code=true, .*12 elements match .* expected 3/);
  });
});

const lines = (frame: HTMLElement) => [...frame.querySelectorAll('[data-slot="code"] [data-line]')].map((line) => line.textContent);

async function open(template: string) {
  const user = userEvent.setup();
  const view = await render(template, { imports: [ComponentPreview, ComponentPreviewTabs, Sample] });
  await view.fixture.whenStable();
  return { user, view };
}

const frameOf = (element: HTMLElement) => element.closest<HTMLElement>('[data-slot="component-preview"]')!;

describe('the code of a preview', () => {
  it('opens cut to three lines, and View Code shows the whole source with a copy button for all of it', async () => {
    const { user } = await open(`<ng-container sample #sample="sample" /><div docsComponentPreviewTabs label="sample" [code]="sample.code"><p>Example</p></div>`);
    const frame = frameOf(screen.getByText('Example'));
    expect(lines(frame)).toEqual(['line 1', 'line 2', 'line 3']);
    expect(frame.querySelector('[data-slot="code"] code')!.hasAttribute('data-line-numbers')).toBe(true);

    await user.click(within(frame).getByRole('button', { name: 'View Code of sample' }));
    await vi.waitFor(() => expect(lines(frame)).toHaveLength(12));
    expect(frame.querySelector('[data-slot="code"]')!.getAttribute('data-mobile-code-visible')).toBe('true');
    expect(within(frame).queryByRole('button', { name: 'View Code of sample' })).toBeNull();
    expect(screen.getByText('Example')).toBeTruthy();

    await user.click(within(frame).getByRole('button', { name: 'Copy sample' }));
    await vi.waitFor(async () => expect(await navigator.clipboard.readText()).toBe(SOURCE));
  });
});

describe('a preview by name', () => {
  it('draws the demo of a known name in the frame, with the first lines of its source', async () => {
    await open(`<docs-component-preview name="button" label="preview 1" align="start" />`);
    const frame = frameOf(await screen.findByRole('button', { name: 'Submit' }));
    expect(frame.querySelector('[data-slot="preview"] > div')!.getAttribute('data-align')).toBe('start');
    expect(lines(frame)).toHaveLength(3);
    expect(lines(frame)[0]).toBe("import { Component } from '@angular/core';");
    expect(within(frame).getByRole('button', { name: 'View Code of preview 1' })).toBeTruthy();
  });

  it('draws no code with hideCode, and no height or padding of its own with chromeless', async () => {
    await open(`<docs-component-preview name="button" label="preview 1" hideCode chromeless />`);
    const frame = frameOf(await screen.findByRole('button', { name: 'Submit' }));
    expect(frame.querySelector('[data-slot="code"]')).toBeNull();
    expect(frame.querySelector('[data-slot="preview"] > div')!.getAttribute('data-chromeless')).toBe('true');
  });

  it('gives the preview area the height a tall demo asks for, in place of its own', async () => {
    await open(`<docs-component-preview name="button" label="preview 1" previewClass="h-auto min-h-72" />`);
    const area = frameOf(await screen.findByRole('button', { name: 'Submit' })).querySelector('[data-slot="preview"] > div')!;
    expect(area.classList).toContain('min-h-72');
    expect(area.classList).toContain('h-auto');
    expect(area.classList).not.toContain('h-72');
  });

  it('says so for an unknown name, and draws no frame', async () => {
    await open(`<docs-component-preview name="no-such-example" label="preview 1" />`);
    const message = await screen.findByText(/not found in registry/);
    expect(message.textContent?.replace(/\s+/g, ' ').trim()).toBe('Component no-such-example not found in registry.');
    expect(document.querySelector('[data-slot="component-preview"]')).toBeNull();
  });
});

describe('a page with two previews', () => {
  const page = `<docs-component-preview name="button" label="preview 1" /><docs-component-preview name="input" label="preview 2" />`;

  it('is agent-ready: an agent finds every control of both frames by a name of its own', async ({ task }) => {
    const { view } = await open(page);
    await screen.findByRole('button', { name: 'View Code of preview 2' });
    await screen.findByRole('button', { name: 'View Code of preview 1' });
    const ready = await checkAgentReady(bridge, view.fixture, 'component preview');
    const meta: AgentReadyMeta = {
      kind: 'K5',
      proof: false,
      summary:
        `K5 component preview: ${ready.entries} entries of the bridge, ${ready.probes} steps sent by label, ${ready.natives} native interactive elements, ` +
        `and ${ready.claimed} other elements that act as a control. First render in jsdom of the button demo and the input demo, each in a frame with its code cut to three lines. ` +
        (ready.failures.length ? `${ready.failures.length} failed.` : 'Every entry has a name that means it alone, and every one of those elements is a ui-sdk part.'),
      failures: ready.failures,
    };
    (task.meta as { t0?: AgentReadyMeta }).t0 = meta;
    expect(ready.failures, meta.summary).toEqual([]);
  });

  it('lets an agent press View Code by name, and only that frame shows its whole source', async () => {
    const { view } = await open(page);
    const button = frameOf(await screen.findByRole('button', { name: 'View Code of preview 1' }));
    const input = frameOf(await screen.findByRole('button', { name: 'View Code of preview 2' }));

    const shared = await bridge.agent.act({ steps: [{ ref: 'View Code', action: 'press' }] });
    expect(shared.ok).toBe(false);
    const pressed = await bridge.agent.act({ steps: [{ ref: 'View Code of preview 1', action: 'press' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    await view.fixture.whenStable();

    expect(lines(button).length).toBeGreaterThan(3);
    expect(lines(button).join('\n')).toContain("selector: 'docs-button-demo'");
    expect(lines(input)).toHaveLength(3);
  });
});
