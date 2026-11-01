# Colour palette

The app's colours used to come from the HEX TRAK slide set: a teal ground with peach hexes. To give the designer a look of
its own, two candidates were compared with it, and **drafting sheet** was chosen (2026-11-01), with a dark mode of its
own that follows the system setting. The colours are the variables in `:root` of `src/index.css`; the PDF has its own,
always light, in `src/export/drawing.ts`.

The pictures show one KATO N layout with every colour the canvas uses: level 0 and level 1 tiles, a ramp marked steep
(6% against the 5% limit), open track ends (orange), mismatched ends (red), and a selected tile (blue outline).
Regenerate them with `node scripts/palette-comparison.mjs` (Playwright's Firefox; see "Tools" in the README): drafting
sheet is the app as it is, in light and dark mode; the slide set and workbench override its colour variables.

## Drafting sheet (chosen)

Near-white tiles on a cool grey ground, pale blue for level 1, dark slate track bed with steel-grey rails.

- Unlike the slide set; reads like a track plan on paper.
- The status colours (orange, red, blue) stand out more on white than on peach.
- Prints well: pale tiles use little ink and stay clear in grey (see [PDF](#pdf)).

![Drafting palette](palette/drafting.png)

![Drafting palette, close up](palette/drafting-close.png)

### Dark mode

The same design turned over, when the system is set to dark: slate tiles a step lighter than a deep slate ground, blue
for level 1, light track, and the status colours brightened to keep their contrast. Panels, buttons, tabs, menus and the
outline around canvas labels go dark too; native controls (the build option list, the grade field) follow through
`color-scheme`. The PDF stays light.

![Drafting palette, dark](palette/drafting-dark.png)

![Drafting palette, dark, close up](palette/drafting-dark-close.png)

## The others compared

### Slide set (before)

![Slide set palette](palette/slide-set.png)

![Slide set palette, close up](palette/slide-set-close.png)

### Workbench

Birch-plywood tiles on a dark slate ground, sage for level 1. Distinctive, like modules on a table, but its panels stay
light and its bright tiles are the lightest thing on screen, so it isn't a dark mode in itself; the PDF would need
colours of its own, and level 0 and level 1 are close in tone.

![Workbench palette](palette/workbench.png)

![Workbench palette, close up](palette/workbench-close.png)

## PDF

The PDF's layout drawing, as the app draws it (ramp tiles numbered A1–A4; no grid, selection or end marks), in the slide
set's colours and in drafting's, each also in grey as a black-and-white printer gives it.

![The PDF drawing in each palette, in colour and in grey](palette/pdf.png)

- **Slide set:** in grey the peach tiles turn mid-grey, so the grey track has little contrast, and level 1 can hardly be
  told from level 0.
- **Drafting:** the dark track stands out on near-white in colour and in grey, and the pages use far less ink. Level 1 is
  a stronger blue than on screen, `#c8d9ef`, so it still shows in grey.

PDF colours: tile `#fbfaf6`, level 1 `#c8d9ef`, outline `#39424b`, bed `#454b52`, rails `#aeb5bd`, joints `#1d2228`,
labels `#1b2026`.

## Values

| Variable | Use | Drafting | Drafting, dark | Slide set (before) |
|---|---|---|---|---|
| `--bg` | canvas ground | `#dfe4e8` | `#1b2127` | `#9fc7bd` |
| `--panel` | side panels, toolbar | `#f7f8f9` | `#252c33` | `#f4f1ec` |
| `--panel-border` | panel lines, buttons | `#c5ccd3` | `#3d4650` | `#c9c2b8` |
| `--control` | buttons, tabs, menus | `#fff` | `#2f3740` | `#fff` |
| `--hover` | palette item under the pointer | `rgba(0, 0, 0, 0.06)` | `rgba(255, 255, 255, 0.06)` | `rgba(0, 0, 0, 0.06)` |
| `--hex` | level 0 tile | `#fbfaf6` | `#2f3740` | `#fdc690` |
| `--hex-level-1` | level 1 tile | `#d9e6f6` | `#34507a` | `#c9c3ef` |
| `--hex-edge` | tile outline | `#39424b` | `#5d6874` | `#222` |
| `--grid` | empty grid lines | `rgba(40, 60, 80, 0.14)` | `rgba(255, 255, 255, 0.07)` | `rgba(0, 0, 0, 0.12)` |
| `--level-shadow` | shadow under level 1 | `rgba(0, 0, 0, 0.28)` | `rgba(0, 0, 0, 0.5)` | `rgba(0, 0, 0, 0.28)` |
| `--bed` | track bed | `#454b52` | `#7d8792` | `#8f8a88` |
| `--rail` | rails | `#aeb5bd` | `#d0d6dc` | `#c9bfbc` |
| `--joint` | piece joints | `#1d2228` | `#e6ebf0` | `#222` |
| `--select` | selection | `#1f5fbf` | `#5a9bf0` | `#1f5fbf` |
| `--on-select` | text on the selection colour | `#fff` | `#0f1720` | `#fff` |
| `--label-halo` | outline around canvas labels | `#fff` | `#1b2127` | `#fff` |
| `--blocked` | blocked drop, overlap | `#d33` | `#ff5a5a` | `#d33` |
| `--steep` | steep ramp | `#8f6c00` | `#e0b43c` | `#c66a00` |
| `--end-open` | open track end | `#e8790c` | `#ff9a2e` | `#e8890c` |
| `--end-mismatch` | mismatched end | `#d11` | `#ff4d4d` | `#d11` |
| `--notice` | notice box | `#fff8e6` | `#3a3320` | `#fff8e6` |
| `--notice-border` | notice box edge | `#e8b04a` | `#8a6d2a` | `#e8b04a` |
| `--text` | text | `#1b2026` | `#e6ebf0` | `#1a1a1a` |
| `--muted` | secondary text | `#56606a` | `#9aa5b1` | `#5b5650` |

Workbench's values are in `scripts/palette-comparison.mjs`.

## Still to do

- **Printed (flex) track** gets a colour of its own in milestone Z.6 (`z-scale` branch): a teal-green such as `#2b8a7e`
  in light mode, a lighter one in dark.
- **A toolbar switch** for light and dark, if following the system setting turns out not to be enough.
