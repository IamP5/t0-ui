import type { CanMatchFn, ResolveFn, Routes } from '@angular/router';
import { lazy } from './shell/lazy';
import { PageContainer } from './site/page-container';
import { SiteLayout } from './site/site-layout';

const title = (page: string) => `${page} · t0-ui`;

/** A route's component: the export `name` of a file that loads through lazy(). Shorter in the initial script than a `.then` per route. */
const page =
  <M, K extends keyof M>(load: () => Promise<M>, name: K) =>
  () =>
    lazy(() => load().then((module) => module[name]));

const previewPage = page(() => import('./pages/preview/preview-page'), 'PreviewPage');

// The docs content loads with the docs, never with the shell, so every use of it is a dynamic import.
const docsContent = () => lazy(() => import('./docs/content'));
const docTitle: ResolveFn<string> = async (route) => {
  const { docSlug, findDocLink } = await docsContent();
  // Every segment under /docs, whichever child route matched.
  const segments = route.pathFromRoot.flatMap((part) => part.url).slice(1);
  return title(findDocLink(docSlug(segments))?.title ?? 'Docs');
};
// ExamplePage draws a component that has a demo and no page file yet, and says so for a name nobody
// planned. A component with a file is a docs page, and one that meta.json plans with no demo yet
// goes on to the "not written yet" page. A variant demo such as button-outline is not a component.
const drawnByExamplePage: CanMatchFn = async (_route, segments) => {
  const name = segments[0]?.path ?? '';
  const slug = `components/${name}`;
  const [{ componentNames }, { findDocLink, loadDocPage }] = await Promise.all([lazy(() => import('./examples')), docsContent()]);
  if (await lazy(() => loadDocPage(slug))) return false;
  return (componentNames as readonly string[]).includes(name) || findDocLink(slug) === undefined;
};

export const routes: Routes = [
  // Bare: an iframe or a screenshot shows one block or example with no chrome around it.
  { path: 'preview/:name', title: (route) => title(route.paramMap.get('name')!), loadComponent: previewPage },
  { path: 'view/:name', title: (route) => title(route.paramMap.get('name')!), loadComponent: previewPage },
  {
    path: '',
    component: SiteLayout,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 't0-ui',
        loadComponent: page(() => import('./pages/home-page'), 'HomePage'),
      },
      {
        path: 'docs',
        loadComponent: page(() => import('./docs/layout/docs-layout'), 'DocsLayout'),
        resolve: { tree: () => docsContent().then((m) => m.docsTree) },
        children: [
          {
            // These two draw their own content until the content pipeline serves them.
            path: 'components',
            // /docs/components itself is a written page, so it goes on to the docs page route below.
            canMatch: [(_route, segments) => segments.length > 1],
            loadComponent: page(() => import('./docs/layout/docs-frame'), 'DocsOutletFrame'),
            children: [
              {
                path: ':name',
                canMatch: [drawnByExamplePage],
                title: docTitle,
                loadComponent: page(() => import('./examples/example-page'), 'ExamplePage'),
              },
            ],
          },
          { path: '**', title: docTitle, loadComponent: page(() => import('./docs/layout/docs-page'), 'DocsPage') },
        ],
      },
      {
        path: 'blocks',
        title: title('Blocks'),
        loadComponent: page(() => import('./pages/blocks/blocks-page'), 'BlocksPage'),
      },
      { path: 'charts', pathMatch: 'full', redirectTo: 'charts/area' },
      {
        path: 'charts/:type',
        title: title('Charts'),
        loadComponent: page(() => import('./pages/charts/charts-page'), 'ChartsPage'),
      },
      {
        path: 'colors',
        title: title('Colors'),
        loadComponent: page(() => import('./pages/colors/colors-page'), 'ColorsPage'),
      },
      {
        path: 'examples/:name',
        title: title('Examples'),
        loadComponent: page(() => import('./pages/examples/examples-page'), 'ExamplesPage'),
      },
      {
        path: 'typeset',
        title: title('Typeset'),
        loadComponent: page(() => import('./typeset/typeset-page'), 'TypesetPage'),
      },
      {
        path: 'sink',
        title: title('Kitchen Sink'),
        loadComponent: page(() => import('./pages/sink/sink-page'), 'SinkPage'),
      },
      {
        path: '',
        component: PageContainer,
        children: [
          {
            path: 'create',
            title: title('Create a theme'),
            loadComponent: page(() => import('./create/create-page'), 'CreatePage'),
          },
          {
            path: 'motion',
            title: title('Motion'),
            loadComponent: page(() => import('./motion/motion-page'), 'MotionPage'),
          },
        ],
      },
      { path: 'themes', redirectTo: 'create' },
      { path: 'components', pathMatch: 'full', redirectTo: 'docs/components' },
      { path: 'components/:name', redirectTo: 'docs/components/:name' },
      { path: '**', redirectTo: '' },
    ],
  },
];
