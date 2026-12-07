import type { CanMatchFn, ResolveFn, Routes } from '@angular/router';
import { PageContainer } from './site/page-container';
import { SiteLayout } from './site/site-layout';

const title = (page: string) => `${page} · t0-ui`;

const previewPage = () => import('./pages/preview/preview-page').then((m) => m.PreviewPage);

// The docs content loads with the docs, never with the shell, so every use of it is a dynamic import.
const docsContent = () => import('./docs/content');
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
  const [{ componentNames }, { findDocLink, loadDocPage }] = await Promise.all([import('./examples'), docsContent()]);
  if (await loadDocPage(slug)) return false;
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
        loadComponent: () => import('./pages/home-page').then((m) => m.HomePage),
      },
      {
        path: 'docs',
        loadComponent: () => import('./docs/layout/docs-layout').then((m) => m.DocsLayout),
        resolve: { tree: () => docsContent().then((m) => m.docsTree) },
        children: [
          {
            // These two draw their own content until the content pipeline serves them.
            path: 'components',
            loadComponent: () => import('./docs/layout/docs-frame').then((m) => m.DocsOutletFrame),
            children: [
              {
                path: '',
                pathMatch: 'full',
                title: title('Components'),
                loadComponent: () => import('./pages/components-page').then((m) => m.ComponentsPage),
              },
              {
                path: ':name',
                canMatch: [drawnByExamplePage],
                title: docTitle,
                loadComponent: () => import('./examples/example-page').then((m) => m.ExamplePage),
              },
            ],
          },
          { path: '**', title: docTitle, loadComponent: () => import('./docs/layout/docs-page').then((m) => m.DocsPage) },
        ],
      },
      {
        path: 'blocks',
        title: title('Blocks'),
        loadComponent: () => import('./pages/blocks/blocks-page').then((m) => m.BlocksPage),
      },
      { path: 'charts', pathMatch: 'full', redirectTo: 'charts/area' },
      {
        path: 'charts/:type',
        title: title('Charts'),
        loadComponent: () => import('./pages/charts/charts-page').then((m) => m.ChartsPage),
      },
      {
        path: 'colors',
        title: title('Colors'),
        loadComponent: () => import('./pages/colors/colors-page').then((m) => m.ColorsPage),
      },
      {
        path: 'examples/:name',
        title: title('Examples'),
        loadComponent: () => import('./pages/examples/examples-page').then((m) => m.ExamplesPage),
      },
      {
        path: 'sink',
        title: title('Kitchen Sink'),
        loadComponent: () => import('./pages/sink/sink-page').then((m) => m.SinkPage),
      },
      {
        path: '',
        component: PageContainer,
        children: [
          {
            path: 'create',
            title: title('Create a theme'),
            loadComponent: () => import('./create/create-page').then((m) => m.CreatePage),
          },
          {
            path: 'motion',
            title: title('Motion'),
            loadComponent: () => import('./motion/motion-page').then((m) => m.MotionPage),
          },
          {
            path: 'typeset',
            title: title('Typeset'),
            loadComponent: () => import('./typeset/typeset-page').then((m) => m.TypesetPage),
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
