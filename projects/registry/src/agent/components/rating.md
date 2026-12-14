Use it to collect a score, such as how a stay went, or to show one, such as an average. It is a radio group drawn as a row of stars. For a choice between options that are not a score use Radio Group or Segmented Control, and for a number on a scale of more than ten steps use Slider.

Write one element, `<div t0Rating aria-label="Rating"></div>`. It draws its own stars, so there is no item part and no loop. Set `max` for another number of stars. Give it a name: set `aria-label`, or put it in a `t0Field` with a `t0FieldLabel`. An agent finds it by that name and picks a score with `setValue` and a number.

The value is a number or `null`, and `null` means no score yet. It is never 0. Set `defaultValue`, or bind `[(value)]`. `[step]="0.5"` gives half stars, and `deselectable` lets a press on the picked star clear the score.

To show an average, set `readOnly` and `[value]="4.2"`. Any fraction shows. Do not write `aria-label` on a read-only rating, because it replaces the score a screen reader reads. Pass `getValueLabel`, such as `(value, max) => 'Rated ' + value + ' out of ' + max`. In a `t0Field` the label names it and the score describes it.

`size` is `sm`, `default` or `lg`. A text color on the rating, such as `class="text-amber-500"`, colors the full stars. To draw another icon, put one `<ng-template><svg lucideHeart /></ng-template>` in it. The rating draws the template twice for each star, so keep it to one icon with no id and no state. The icon is filled, so take one closed shape, and in Phosphor and Remix Icon its filled form. For another size than the three, write a `size-*` class on that icon. A `[&_svg]:size-8` on the rating does nothing.

Read `#rating="t0Rating"` and `rating.state()` to show the score as text: `highlighted` is the one under the pointer and `value` the picked one.

Rating does not support `[formControl]` or `ngModel`. Use Signal Forms with `[formField]` on it, or bind `[value]` and `(valueChange)`. `[formField]` does not pass on `readonly` of the form, so bind `[readOnly]="review.stay().readonly()"` beside it. Set `name` to submit the score with a native form.
