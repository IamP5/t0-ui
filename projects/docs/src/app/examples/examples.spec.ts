import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { queryAllByRole, screen, within } from '@testing-library/angular';
import { routes } from '../app.routes';
import { componentNames, exampleNames, examples } from './index';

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
    const source = await examples[name].source();
    expect(source).toContain(`selector: 'docs-${name}-demo'`);
    expect(source).not.toContain('${');
  });
});

describe('component labs', () => {
  const withLab = exampleNames.filter((name) => 'lab' in examples[name]);

  it('has a lab for every component', () => {
    expect(withLab).toEqual([...componentNames]);
  });

  it.each(withLab)('%s lab renders', async (name) => {
    const fixture = TestBed.createComponent(await examples[name].lab!());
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

  it('shows the demo, the install command and the source', async () => {
    const harness = await RouterTestingHarness.create('/components/dialog');
    await harness.fixture.whenStable();

    expect(screen.getByRole('heading', { level: 1, name: 'Dialog' })).toBeTruthy();
    const code = (label: string) => screen.getByRole('button', { name: `Copy ${label}` }).closest('figure')!.querySelector('pre')!;
    expect(code('Install').textContent).toBe('npx shadcn@4.24.1 add @t0/dialog');
    expect(screen.getByRole('button', { name: 'Edit profile' })).toBeTruthy();
    expect(code('Source').textContent).toContain('docs-dialog-demo');
  });

  it('shows the lab under the demo', async () => {
    const harness = await RouterTestingHarness.create('/components/button');
    await harness.fixture.whenStable();

    const lab = screen.getByRole('region', { name: 'Every variant' });
    expect(within(lab).getByRole('button', { name: 'destructive lg' })).toBeTruthy();
  });

  it('says so when no component has the name', async () => {
    const harness = await RouterTestingHarness.create('/components/nope');
    await harness.fixture.whenStable();

    expect(screen.getByRole('heading', { level: 1, name: 'Component not found' })).toBeTruthy();
  });
});
