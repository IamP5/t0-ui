Use it for the time that is left to one date, such as a launch, the end of a sale or a limit to pay. For the time that passed, or for a date in text, write the text with no component. For a number that changes for another reason use Animated Counter.

Put `t0Countdown` on a `div` with `[to]` and an `aria-label` that says what the time runs to. Write one `t0CountdownSegment` with a `unit` for each of `days`, `hours`, `minutes` and `seconds` that you want, from the largest to the smallest. Leave the segments empty. They draw the number, and the name of the unit in the language of the app. Text inside a segment replaces that name. The largest segment holds the time of the larger units you leave out.

`to` takes a `Date`, milliseconds or a string. Give a string a time zone: `2027-01-01T00:00:00Z`. In an app that renders on a server, bind `[now]` to the time of that render, or the page shows dashes until it runs in the browser. Do not write a timer of your own.

`variant="inline"` writes the time inside a sentence or a badge, as `2d 04h`. Put it and its segments on a `span` there. For `12:05:09`, put `<span aria-hidden="true">:</span>` between the segments, and `dir="ltr"` on `t0Countdown`: a time with colons runs from left to right on every page. Set the size with a text class on `t0Countdown`, such as `class="text-5xl"`.

`(complete)` runs once when the time comes, and not for a date that had passed at the start. Change the page there, for example show a link. `countdown.remaining()` of `#countdown="t0Countdown"` is 0 from then on, and also for a date that had passed.

A screen reader does not hear the seconds go by. Set `announce` only for a short limit that people act on. It says the time that is left each time a minute ends. Do not put `aria-live` on or around the countdown.
