import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { queryAllByRole, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { routes } from '../app.routes';
import { componentNames, exampleNames, examples, findExample } from './index';

const CONTROL_ROLES = [
  'button',
  'checkbox',
  'combobox',
  'link',
  'listbox',
  'radio',
  'radiogroup',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'textbox',
] as const;

// Each render test pays for its lazy import, which takes over 5s when other suites run beside it.
const RENDER_TIMEOUT_MS = 20_000;

describe('component demos', () => {
  it.each(exampleNames)('%s demo renders with a name on every control', async (name) => {
    const fixture = TestBed.createComponent(await examples[name].component());
    fixture.detectChanges();
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.childElementCount, `${name} demo rendered nothing`).toBeGreaterThan(0);
    for (const role of CONTROL_ROLES) {
      const unnamed = queryAllByRole(host, role, { name: (accessibleName) => !accessibleName });
      expect(unnamed, `${name} demo has a ${role} with no accessible name`).toEqual([]);
    }
  }, RENDER_TIMEOUT_MS);

  it.each(exampleNames)('%s demo source follows the file contract', async (name) => {
    const { text: source, lines } = await examples[name].source();
    expect(source).toContain(`selector: 'docs-${name}-demo'`);
    expect(source).not.toContain('${');
    expect(lines).toHaveLength(source.split('\n').length);
  });
});

describe('component labs', () => {
  const withLab = exampleNames.filter((name) => 'lab' in examples[name]);

  it('has a lab for every component', () => {
    expect(withLab).toEqual([...componentNames]);
  });

  it.each(withLab)('%s lab renders', async (name) => {
    const fixture = TestBed.createComponent(await findExample(name)!.lab!());
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.childElementCount, `${name} lab rendered nothing`).toBeGreaterThan(0);
  }, RENDER_TIMEOUT_MS);
});

describe('/components', () => {
  it('links every component and no variant demo', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create('/components');
    await harness.fixture.whenStable();

    const links = within(screen.getByRole('list', { name: 'Components' })).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(componentNames.map((name) => `/components/${name}`));
  });
});

describe('/components/:name', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('shows the demo in the preview frame, its source under View Code, and the install command', async () => {
    const harness = await RouterTestingHarness.create('/components/dialog');
    await harness.fixture.whenStable();

    expect(screen.getByRole('heading', { level: 1, name: 'Dialog' })).toBeTruthy();
    const frame = (await screen.findByRole('button', { name: 'Edit profile' })).closest<HTMLElement>('[data-slot="component-preview"]')!;
    expect(frame.closest('.typeset')).not.toBeNull();
    expect(frame.querySelectorAll('[data-slot="code"] [data-line]')).toHaveLength(3);
    await userEvent.setup().click(within(frame).getByRole('button', { name: 'View Code of the demo' }));
    await vi.waitFor(() => expect(frame.querySelector('[data-slot="code"] pre')!.textContent).toContain("selector: 'docs-dialog-demo'"));
    const install = screen.getByRole('button', { name: 'Copy Install' }).closest('figure')!.querySelector('pre')!;
    expect(install.textContent).toBe('npx shadcn@4.24.1 add @t0/dialog');
  });

  it('shows the lab in a frame of its own under the demo, with no code', async () => {
    // The toggle has a demo and no page file. A component with a file, such as the button, is a docs page.
    const harness = await RouterTestingHarness.create('/components/toggle');
    await harness.fixture.whenStable();

    const lab = await screen.findByRole('region', { name: 'Every variant' });
    const frame = within(lab).getByRole('button', { name: 'Locked on' }).closest<HTMLElement>('[data-slot="component-preview"]')!;
    expect(lab.contains(frame)).toBe(true);
    expect(frame.querySelector('[data-slot="code"]')).toBeNull();
    expect(document.querySelectorAll('[data-slot="component-preview"]')).toHaveLength(2);
  });

  // jsdom lays nothing out, so these read the classes; verification/layout/component-preview.test.ts
  // measures the frames in Chromium.
  it('lets a tall demo grow the frame, and keeps the frame at least as tall as upstream', async () => {
    const harness = await RouterTestingHarness.create('/components/questionnaire');
    await harness.fixture.whenStable();

    const frame = (await screen.findByRole('button', { name: 'View Code of the demo' })).closest<HTMLElement>('[data-slot="component-preview"]')!;
    const area = frame.querySelector('[data-slot="preview"] > div')!;
    expect(area.classList).toContain('min-h-72');
    expect(area.classList).not.toContain('h-72');
  });

  it('lays the lab out as a block that scrolls sideways, so its root takes the width of the frame', async () => {
    const harness = await RouterTestingHarness.create('/components/carousel');
    await harness.fixture.whenStable();

    const lab = await screen.findByRole('region', { name: 'Every variant' });
    const area = lab.querySelector('[data-slot="preview"] > div')!;
    expect(area.classList).toContain('block');
    expect(area.classList).toContain('overflow-x-auto');
    expect(area.classList).not.toContain('flex');
  });

  it('names a page of two words by both', async () => {
    const harness = await RouterTestingHarness.create('/components/alert-dialog');
    await harness.fixture.whenStable();

    expect(screen.getByRole('heading', { level: 1, name: 'Alert Dialog' })).toBeTruthy();
  });

  it('says so when no component has the name', async () => {
    const harness = await RouterTestingHarness.create('/components/nope');
    await harness.fixture.whenStable();

    expect(screen.getByRole('heading', { level: 1, name: 'Component not found' })).toBeTruthy();
  });

  it('says so for a variant demo, which is an example and not a component', async () => {
    const harness = await RouterTestingHarness.create('/components/button-outline');
    await harness.fixture.whenStable();

    expect(screen.getByRole('heading', { level: 1, name: 'Component not found' })).toBeTruthy();
    expect(document.querySelector('[data-slot="component-preview"]')).toBeNull();
  });
});
