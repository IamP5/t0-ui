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

/** A route with a fixed title, in one call: eight of them spell the same three keys. */
const titled = <M, K extends keyof M>(path: string, name: string, load: () => Promise<M>, component: K) => ({
  path,
  title: title(name),
  loadComponent: page(load, component),
});

const redirect = (path: string, redirectTo: string, pathMatch?: 'full'): Routes[number] => ({ path, redirectTo, pathMatch });

// Bare: an iframe or a screenshot shows one block or example with no chrome around it.
const bare = (path: string, style?: 'new-york-v4'): Routes[number] => ({
  path,
  data: { style },
  title: (route) => title(route.paramMap.get('name')!),
  loadComponent: page(() => import('./pages/preview/preview-page'), 'PreviewPage'),
});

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
  bare('preview/:name'),
  bare('view/:name', 'new-york-v4'),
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
      titled('blocks', 'Blocks', () => import('./pages/blocks/blocks-page'), 'BlocksPage'),
      {
        // Upstream titles a category page "<Category> Blocks". Each slug is one word, so it capitalizes to the name.
        path: 'blocks/:category',
        title: (route) => {
          const slug = route.paramMap.get('category')!;
          return title(`${slug.charAt(0).toUpperCase()}${slug.slice(1)} Blocks`);
        },
        loadComponent: page(() => import('./pages/blocks/blocks-page'), 'BlocksPage'),
      },
      redirect('charts', 'charts/area', 'full'),
      titled('charts/:type', 'Charts', () => import('./pages/charts/charts-page'), 'ChartsPage'),
      titled('colors', 'Colors', () => import('./pages/colors/colors-page'), 'ColorsPage'),
      titled('examples/:name', 'Examples', () => import('./pages/examples/examples-page'), 'ExamplesPage'),
      titled('typeset', 'Typeset', () => import('./typeset/typeset-page'), 'TypesetPage'),
      titled('sink', 'Kitchen Sink', () => import('./pages/sink/sink-page'), 'SinkPage'),
      {
        path: '',
        component: PageContainer,
        children: [
          titled('create', 'Create a theme', () => import('./create/create-page'), 'CreatePage'),
          titled('motion', 'Motion', () => import('./motion/motion-page'), 'MotionPage'),
        ],
      },
      redirect('themes', 'create'),
      redirect('components', 'docs/components', 'full'),
      redirect('components/:name', 'docs/components/:name'),
      redirect('**', ''),
    ],
  },
];
