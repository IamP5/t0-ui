import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 't0-ui',
    loadComponent: () => import('./pages/home-page').then((m) => m.HomePage),
  },
  {
    path: 'create',
    title: 'Create a theme · t0-ui',
    loadComponent: () => import('./create/create-page').then((m) => m.CreatePage),
  },
  {
    path: 'motion',
    title: 'Motion · t0-ui',
    loadComponent: () => import('./motion/motion-page').then((m) => m.MotionPage),
  },
  {
    path: 'typeset',
    title: 'Typeset · t0-ui',
    loadComponent: () => import('./typeset/typeset-page').then((m) => m.TypesetPage),
  },
  {
    path: 'components',
    title: 'Components · t0-ui',
    loadComponent: () => import('./pages/components-page').then((m) => m.ComponentsPage),
  },
  {
    path: 'components/:name',
    title: (route) => `${route.paramMap.get('name')} · t0-ui`,
    loadComponent: () => import('./examples/example-page').then((m) => m.ExamplePage),
  },
  { path: '**', redirectTo: '' },
];
