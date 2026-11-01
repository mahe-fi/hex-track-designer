# Colour palette: candidates

The app's colours come from the HEX TRAK slide set: a teal ground with peach hexes. To give the designer a look of its
own, two candidates are compared here with the current palette, on the same KATO N layout. Drafting sheet is preferred
(2026-11-01), with a dark mode of its own; nothing is changed in the app yet.

The layout shows every colour the canvas uses: level 0 and level 1 tiles, a ramp marked steep (6% against the 5% limit),
open track ends (orange), mismatched ends (red), and a selected tile (blue outline).

Regenerate the pictures with `node scripts/palette-comparison.mjs` (Playwright's Firefox; see "Tools" in the README). The
script only overrides the colour variables in `src/index.css` (and, for the dark palette, the few controls the
stylesheet colours white outright); the app is unchanged.

## Current: from the slide set

![Current palette](palette/current.png)

![Current palette, close up](palette/current-close.png)

## Candidate 1: drafting sheet

Near-white tiles on a cool grey ground, pale blue for level 1, dark slate track bed with steel-grey rails.

- Looks unlike the slide set; reads like a track plan on paper.
- The status colours (orange, red, blue) stand out more on white than on peach.
- Prints well: pale tiles use little ink and stay clear in grey.
- Plainer and less playful than the current look.

![Drafting palette](palette/drafting.png)

![Drafting palette, close up](palette/drafting-close.png)

### Dark mode: drafting sheet, dark

The same design turned over, for the system's dark setting: slate tiles a step lighter than a deep slate ground, muted
blue for level 1, light track, and the status colours brightened to keep their contrast. Panels and controls go dark
too.

- The track is the brightest thing on the canvas, as the tiles are on the light version.
- Level 1 is a little subtle against level 0; a stronger blue (around `#34507a`) would help.
- Buttons, tabs, menus, inputs and the outline around canvas labels are white in the stylesheet; a dark mode makes them
  variables. The PDF stays light, as it is for paper.

![Drafting palette, dark](palette/drafting-dark.png)

![Drafting palette, dark, close up](palette/drafting-dark-close.png)

## Candidate 2: workbench

Birch-plywood tiles on a dark slate ground, sage for level 1, dark track bed with light rails.

- Distinctive; looks like modules laid out on a table.
- The PDF would need lighter colours of its own: nobody wants to print a dark ground.
- Level 0 and level 1 are closer in tone than in the other two.
- Not a dark mode in itself: its panels stay light and its bright tiles are the lightest thing on screen.

![Workbench palette](palette/workbench.png)

![Workbench palette, close up](palette/workbench-close.png)

## PDF

The PDF's layout drawing has its own colours (in `src/export/drawing.ts`), and stays light in either screen mode, as it
is for paper. Below is the app's own drawing of the same layout, as the PDF prints it (ramp tiles numbered A1–A4, no
grid, selection or end marks), in the current colours and in drafting colours, each also in grey as a black-and-white
printer gives it.

![The PDF drawing in each palette, in colour and in grey](palette/pdf.png)

- **Current:** in grey the peach tiles turn mid-grey, so the grey track has little contrast, and level 1 can hardly be
  told from level 0.
- **Drafting:** the dark track stands out on near-white in colour and in grey, and the pages use far less ink.
  Level 1 is faint in grey; a stronger blue for the PDF (around `#c8d9ef`) would help.

PDF colours for drafting: tile `#fbfaf6`, level 1 `#d9e6f6`, outline `#39424b`, bed `#454b52`, rails `#aeb5bd`, joints
`#1d2228`, labels `#1b2026`.

## Values

Variables in `:root` of `src/index.css`. The panel, text and notice colours change little; the canvas carries the look.

| Variable | Use | Current | Drafting | Drafting, dark | Workbench |
|---|---|---|---|---|---|
| `--bg` | canvas ground | `#9fc7bd` | `#dfe4e8` | `#1b2127` | `#36414a` |
| `--panel` | side panels, toolbar | `#f4f1ec` | `#f7f8f9` | `#252c33` | `#f2efe9` |
| `--panel-border` | panel lines, buttons | `#c9c2b8` | `#c5ccd3` | `#3d4650` | `#c8c1b6` |
| `--hex` | level 0 tile | `#fdc690` | `#fbfaf6` | `#2f3740` | `#e8d6b3` |
| `--hex-level-1` | level 1 tile | `#c9c3ef` | `#d9e6f6` | `#2e4058` | `#c4d4b8` |
| `--hex-edge` | tile outline | `#222` | `#39424b` | `#5d6874` | `#2a2622` |
| `--grid` | empty grid lines | `rgba(0, 0, 0, 0.12)` | `rgba(40, 60, 80, 0.14)` | `rgba(255, 255, 255, 0.07)` | `rgba(255, 255, 255, 0.10)` |
| `--bed` | track bed | `#8f8a88` | `#454b52` | `#7d8792` | `#3d3a37` |
| `--rail` | rails | `#c9bfbc` | `#aeb5bd` | `#d0d6dc` | `#b9b4ad` |
| `--joint` | piece joints | `#222` | `#1d2228` | `#e6ebf0` | `#111` |
| `--blocked` | blocked drop | `#d33` | `#d33` | `#ff5a5a` | `#d33` |
| `--select` | selection | `#1f5fbf` | `#1f5fbf` | `#5a9bf0` | `#2f7de1` |
| `--steep` | steep ramp | `#c66a00` | `#b58900` | `#e0b43c` | `#b58900` |
| `--end-open` | open track end | `#e8890c` | `#e8790c` | `#ff9a2e` | `#f08a00` |
| `--end-mismatch` | mismatched end | `#d11` | `#d11` | `#ff4d4d` | `#e0262a` |
| `--text` | text | `#1a1a1a` | `#1b2026` | `#e6ebf0` | `#1a1a1a` |
| `--muted` | secondary text | `#5b5650` | `#56606a` | `#9aa5b1` | `#5b5650` |

## Not shown here

- **Printed (flex) track** gets a colour of its own in milestone Z.6 (`z-scale` branch); a teal-green such as `#2b8a7e`
  would suit either candidate.
- **The steep-ramp mustard** (`#b58900`) is easier to tell from the open-end orange than the current colour, but is a
  little light as text on near-white; a darker shade would do if candidate 1 is chosen.
