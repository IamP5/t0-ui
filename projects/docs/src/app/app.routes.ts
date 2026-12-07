import { Routes } from '@angular/router';
import { PageContainer } from './site/page-container';
import { SiteLayout } from './site/site-layout';

const title = (page: string) => `${page} · t0-ui`;

const previewPage = () => import('./pages/preview/preview-page').then((m) => m.PreviewPage);
const docsPage = () => import('./pages/docs/docs-page').then((m) => m.DocsPage);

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
        children: [
          {
            path: 'components',
            component: PageContainer,
            children: [
              {
                path: '',
                title: title('Components'),
                loadComponent: () => import('./pages/components-page').then((m) => m.ComponentsPage),
              },
              {
                path: ':name',
                title: (route) => title(route.paramMap.get('name')!),
                loadComponent: () => import('./examples/example-page').then((m) => m.ExamplePage),
              },
            ],
          },
          { path: '**', title: title('Docs'), loadComponent: docsPage },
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
