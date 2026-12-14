import { Component, signal } from '@angular/core';
import { FormField, disabled, form, readonly } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createTokenInputController, type Token, type TokenInputValue } from '@ui-sdk/angular/token-input';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenDef, TokenInputTokenRemove } from './tag-input';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenDef, TokenInputTokenRemove];
const tag = (text: string): Token => ({ type: 'tag', value: text.toLowerCase(), label: text });
const inside = `
  <div t0TokenInputEditor aria-label="Topics" placeholder="Add a topic"></div>
  <span *t0TokenInputTokenDef="let token" t0TokenInputToken>{{ token.label }}<span t0TokenInputTokenRemove></span></span>`;
const field = (attributes = '[createToken]="tag"') => `<div t0TokenInput ${attributes}>${inside}</div>`;
const editor = () => screen.getByRole('textbox', { name: 'Topics' });
const tokens = () => [...document.querySelectorAll('[data-slot="token-input-token"]')].map((token) => token.textContent);
/** The tags by their label, and the text between them in quotes. */
const read = (value: TokenInputValue) => value.map((part) => (typeof part === 'string' ? `"${part}"` : part.label));

const open = async (attributes?: string, properties: Record<string, unknown> = {}) => {
  const user = userEvent.setup();
  const controller = createTokenInputController();
  const view = await render(`${field(`${attributes ?? '[createToken]="tag"'} [controller]="controller"`)}<button>After</button>`, {
    imports,
    componentProperties: { tag, controller, ...properties },
  });
  await user.click(editor());
  return { user, value: () => read(controller.getValue()), ...view };
};

@Component({
  imports: [...imports, FormField],
  template: `
    <div t0TokenInput [createToken]="tag" [formField]="post.topics" [readOnly]="post.topics().readonly()" (touch)="touches = touches + 1">${inside}</div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  protected readonly tag = tag;
  readonly model = signal<{ topics: TokenInputValue; locked: boolean; kept: boolean }>({
    topics: [tag('Angular')],
    locked: false,
    kept: false,
  });
  readonly post = form(this.model, (path) => {
    disabled(path.topics, ({ valueOf }) => valueOf(path.locked));
    readonly(path.topics, ({ valueOf }) => valueOf(path.kept));
  });
  touches = 0;
}

describe('TokenInput', () => {
  it('is a named text box that draws its tags, and its remove buttons for the pointer alone', async () => {
    await open('[createToken]="tag" [defaultValue]="value"', { value: [tag('One'), tag('Two')] });
    expect(tokens()).toEqual(['One', 'Two']);
    expect(editor()).toHaveAttribute('aria-placeholder', 'Add a topic');
    for (const remove of document.querySelectorAll('[data-slot="token-input-token-remove"]')) expect(remove).toHaveAttribute('aria-hidden', 'true');
  });

  it('makes a tag on Enter and on a comma, and cuts the space around it', async () => {
    const { user, value } = await open();
    await user.keyboard('  Design {Enter}');
    expect(value()).toEqual(['Design']);
    await user.keyboard('Code,');
    expect(value()).toEqual(['Design', 'Code']);
    await user.keyboard(' next');
    expect(value()).toEqual(['Design', 'Code', '" next"']);
    expect(tokens()).toEqual(['Design', 'Code']);
  });

  it('removes the last tag with Backspace, and a tag with its remove button', async () => {
    const { user, value } = await open('[createToken]="tag"');
    await user.keyboard('a,b,c,');
    await user.keyboard('{Backspace}');
    expect(value()).toEqual(['a', 'b']);
    await user.click(document.querySelector('[data-slot="token-input-token-remove"]')!);
    expect(value()).toEqual(['b']);
    expect(editor()).toHaveFocus();
  });

  // jsdom has no ClipboardEvent, so verification/motion/tag-input.test.ts pastes a list.
  it('cuts at the separator it is given', async () => {
    const { user, value } = await open('[createToken]="tag" [separator]="separator"', { separator: ';' });
    await user.keyboard('a,b;c');
    expect(value()).toEqual(['a,b', '"c"']);
  });

  it('holds one tag of each type and value', async () => {
    const { user, value } = await open();
    await user.keyboard('One,ONE,one{Enter}');
    expect(value()).toEqual(['One']);
  });

  it('leaves text that createToken refuses, and keeps the tags beside it', async () => {
    const { user, value } = await open('[createToken]="short"', { short: (text: string) => (text.length < 4 ? tag(text) : null) });
    await user.keyboard('abc,toolong{Enter}');
    expect(value()).toEqual(['abc', '"toolong"']);
  });

  it('keeps refused text apart from the text after it, and lets it be corrected', async () => {
    const email = (text: string) => (text.includes('@') ? tag(text) : null);
    const { user, value } = await open('[createToken]="email" [separator]="separator"', { email, separator: /[\s,]+/ });
    await user.keyboard('bob cleo@example.com ');
    expect(value()).toEqual(['"bob "', 'cleo@example.com']);
    await user.keyboard('x,y,');
    expect(value()).toEqual(['"bob "', 'cleo@example.com', '"x,y,"']);
    await user.keyboard('{Backspace}@z');
    expect(value()).toEqual(['"bob "', 'cleo@example.com', '"x,y@z"']);
    await user.keyboard('{Enter}');
    expect(value()).toEqual(['"bob "', 'cleo@example.com', '"x,"', 'y@z']);
  });

  it.each([['a pattern with flags', /;/gy], ['text that is a rule in a pattern', '.']])('cuts at %s', async (_, separator) => {
    const { user, value } = await open('[createToken]="tag" [separator]="separator"', { separator });
    const key = separator === '.' ? '.' : ';';
    await user.keyboard(`a${key}b${key}`);
    expect(value()).toEqual(['a', 'b']);
  });

  it('makes a tag of the text when focus leaves, and not while it stays', async () => {
    const { user, value } = await open();
    await user.keyboard('late');
    expect(value()).toEqual(['"late"']);
    await user.tab();
    expect(value()).toEqual(['late']);
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  // A tag that wraps to a new line would move the button from under the pointer before its click.
  it('waits for the end of a press that takes the focus, and has the tag by the click', async () => {
    const { user, value, fixture } = await open('[createToken]="tag" (touch)="touched.push(1)"', { touched: [] });
    const touched = (fixture.componentInstance as unknown as { touched: number[] }).touched;
    const after = screen.getByRole('button', { name: 'After' });
    const seen: string[][] = [];
    after.addEventListener('click', () => seen.push(value()));
    await user.keyboard('late');
    await user.pointer({ keys: '[MouseLeft>]', target: after });
    expect(after).toHaveFocus();
    expect([value(), touched.length]).toEqual([['"late"'], 0]);
    await user.pointer({ keys: '[/MouseLeft]', target: after });
    expect(seen).toEqual([['late']]);
    expect([value(), touched.length]).toEqual([['late'], 1]);
  });

  it('makes the tag after a press that ends elsewhere, with no click', async () => {
    const { user, value } = await open();
    await user.keyboard('late');
    await user.pointer({ keys: '[MouseLeft>]', target: screen.getByRole('button', { name: 'After' }) });
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    expect(value()).toEqual(['"late"']);
    await vi.waitFor(() => expect(value()).toEqual(['late']));
  });

  it('leaves the text alone after a press that did not take the focus', async () => {
    const { user, value } = await open();
    await user.keyboard('late');
    const after = screen.getByRole('button', { name: 'After' });
    after.addEventListener('mousedown', (event) => event.preventDefault());
    await user.click(after);
    await new Promise((done) => setTimeout(done));
    expect(editor()).toHaveFocus();
    expect(value()).toEqual(['"late"']);
  });

  it('keeps text as text without createToken', async () => {
    const { user, value } = await open('[separator]="separator"', { separator: ',' });
    await user.keyboard('a,b');
    await user.tab();
    expect(value()).toEqual(['"a,b"']);
  });

  it.each([
    ['with createToken', '[createToken]="tag"', 'tag'],
    ['without createToken', '', 'text'],
  ])('submits its form on Enter once it holds no loose text, %s', async (_, attributes, holds) => {
    const user = userEvent.setup();
    const submit = vi.fn((event: Event) => event.preventDefault());
    await render(`<form (submit)="submit($event)">${field(`${attributes} name="topics"`)}</form>`, { imports, componentProperties: { tag, submit } });
    await user.click(editor());
    await user.keyboard('hello{Enter}');
    expect(submit).toHaveBeenCalledTimes(holds === 'tag' ? 0 : 1);
    await user.keyboard('{Enter}');
    expect(submit).toHaveBeenCalledTimes(holds === 'tag' ? 1 : 2);
    expect(String(new FormData(document.querySelector('form')!).get('topics'))).toContain('hello');
  });

  it.each(['disabled', 'readOnly'])('keeps its value with %s', async (state) => {
    const { user, value } = await open(`[createToken]="tag" [defaultValue]="value" ${state}`, { value: [tag('One')] });
    await user.keyboard('two{Enter}{Backspace}');
    await user.click(document.querySelector('[data-slot="token-input-token-remove"]')!);
    expect(value()).toEqual(['One']);
  });

  it.each(['disabled', 'readOnly'])('leaves text as it is with %s when focus leaves', async (state) => {
    const { user, value } = await open(`[createToken]="tag" [defaultValue]="value" ${state}`, { value: ['loose'] });
    await user.tab();
    expect(value()).toEqual(['"loose"']);
  });

  it('follows a bound value, and an app that refuses a change keeps its own', async () => {
    const changes: unknown[] = [];
    const { user, value, rerender, fixture } = await open('[createToken]="tag" [value]="value" (valueChange)="changes.push($event)"', { value: [tag('One')], changes });
    await user.keyboard('two,');
    expect(value()).toEqual(['One']);
    expect(changes.length).toBeGreaterThan(0);
    const controller = createTokenInputController();
    await rerender({ componentProperties: { tag, controller, changes, value: [tag('Three')] } as object });
    await fixture.whenStable();
    expect(tokens()).toEqual(['Three']);
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0TokenInput class="rounded-none" [createToken]="tag" [defaultValue]="value">
        <div t0TokenInputEditor aria-label="Topics" class="leading-9"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken class="bg-primary">{{ token.label }}<span t0TokenInputTokenRemove class="size-4"></span></span>
      </div>`,
      { imports, componentProperties: { tag, value: [tag('One')] } },
    );
    expect(editor().parentElement).toHaveClass('rounded-none');
    expect(editor().parentElement).not.toHaveClass('rounded-lg');
    expect(editor()).toHaveClass('leading-9');
    expect(document.querySelector('[data-slot="token-input-token"]')).toHaveClass('bg-primary');
    expect(document.querySelector('[data-slot="token-input-token"]')).not.toHaveClass('bg-muted');
    expect(document.querySelector('[data-slot="token-input-token-remove"]')).toHaveClass('size-4');
  });

  it('is named by the label of its field', async () => {
    await render(`<div t0Field><label t0FieldLabel>Labels</label><div t0TokenInput><div t0TokenInputEditor></div></div></div>`, {
      imports: [...imports, Field, FieldLabel],
    });
    expect(screen.getByRole('textbox', { name: 'Labels' })).toHaveAttribute('data-slot', 'token-input-editor');
  });

  describe('with Signal Forms', () => {
    it('follows the form, and the form follows it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.click(editor());
      await user.keyboard('New,');
      expect(read(host.model().topics).sort()).toEqual(['Angular', 'New']);
      host.model.update((value) => ({ ...value, topics: [tag('Reset')] }));
      await fixture.whenStable();
      expect(tokens()).toEqual(['Reset']);
      host.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(editor()).toHaveAttribute('data-disabled');
    });

    it('is read-only with the form, and still touched', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      host.model.update((value) => ({ ...value, topics: ['loose'], kept: true }));
      await fixture.whenStable();
      expect(editor()).toHaveAttribute('data-readonly');
      await user.click(editor());
      await user.tab();
      expect([host.model().topics, host.touches]).toEqual([['loose'], 1]);
    });

    it('touches the field when focus leaves it, after the text became a tag', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.click(editor());
      await user.keyboard('x');
      expect(host.touches).toBe(0);
      await user.tab();
      expect([host.touches, host.post.topics().touched()]).toEqual([1, true]);
      expect(read(host.model().topics).sort()).toEqual(['Angular', 'x']);
    });
  });

  it('lets an agent find the field by name, set its tags and remove one', async () => {
    const { value } = await open('[createToken]="tag" [defaultValue]="value"', { value: [tag('One')] });
    const found = entries().find((entry) => entry.label === 'Topics');
    expect(found?.actions).toEqual(expect.arrayContaining(['setValue', 'insert', 'removeToken']));
    const result = await agent.act({ steps: [{ ref: 'Topics', action: 'setValue', args: [[tag('Two'), tag('Three')]] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(value()).toEqual(['Two', 'Three']);
  });
});
