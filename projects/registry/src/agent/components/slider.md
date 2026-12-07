Slider draws its control, track, indicator and thumbs itself, one thumb for each number in its value. Pass a number for one thumb, or an array such as `[defaultValue]="[20, 80]"` for a range. With no value it has one thumb at `min`, where shadcn's draws two.

Name every slider. `aria-label` on a slider with one thumb names that thumb. On a range it names the group, and `[thumbLabels]="['Minimum price', 'Maximum price']"` names each thumb in order. Inside a `t0Field`, the `t0FieldLabel` does the work of `aria-label`.
