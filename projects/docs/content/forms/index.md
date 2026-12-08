---
title: Forms
description: Build forms with Angular and t0-ui.
---

## Pick Your Forms API

Start by choosing how Angular holds the values of your form. Then follow the instructions to learn how to build forms with t0-ui and the forms API of your choice.

:::linked-cards
::linked-card href="/docs/forms/signal-forms" title="Signal Forms" icon="clipboard-list"
::linked-card href="/docs/forms/reactive-forms" title="Reactive Forms" icon="file-input"
:::

Signal Forms works with every form control t0-ui ships. Reactive Forms and `ngModel` work only with the parts that sit on a native `input`, `textarea` or `select`. A plain `<form>` with no forms package works too: a control given a `name`, such as a checkbox, a select or a switch, submits its value through a native form field.
