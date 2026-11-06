# Colour palette

The designer's look is a **drafting sheet**: near-white tiles on a cool grey ground, pale blue for level 1, dark slate
track bed with steel-grey rails. It reads like a track plan on paper, the status colours (orange, red, blue) stand out on
white, and it prints well. A dark mode follows the system setting. The colours are the variables in `:root` of
`src/index.css`; the PDF has its own, always light, in `src/export/drawing.ts`.

The pictures show one Hex TRAK layout with every colour the canvas uses: level 0 and level 1 tiles, a ramp marked steep
(6% against the 5% limit), open track ends (orange), mismatched ends (red), and a selected tile (blue outline).
Regenerate them with `node scripts/palette-screenshots.mjs` (Playwright's Firefox; see "Tools" in the README).

![The designer, light](palette/drafting.png)

![The designer, light, close up](palette/drafting-close.png)

## Dark mode

The same design turned over, when the system is set to dark: slate tiles a step lighter than a deep slate ground, blue
for level 1, light track, and the status colours brightened to keep their contrast. Panels, buttons, tabs, menus and the
outline around canvas labels go dark too; native controls (the build option list, the grade field) follow through
`color-scheme`. The PDF stays light.

![The designer, dark](palette/drafting-dark.png)

![The designer, dark, close up](palette/drafting-dark-close.png)

## PDF

The PDF's layout drawing, as the app draws it (ramp tiles numbered A1–A4; no grid, selection or end marks), in colour
and in grey as a black-and-white printer gives it. The dark track stands out on near-white either way, and the pages use
little ink. Level 1 is a stronger blue than on screen, `#c8d9ef`, so it still shows in grey.

![The PDF drawing, in colour and in grey](palette/pdf.png)

PDF colours: tile `#fbfaf6`, level 1 `#c8d9ef`, outline `#39424b`, bed `#454b52`, rails `#aeb5bd`, joints `#1d2228`,
labels `#1b2026`. Flex track has no colour of its own in the PDF.

## Values

| Variable | Use | Light | Dark |
|---|---|---|---|
| `--bg` | canvas ground | `#dfe4e8` | `#1b2127` |
| `--panel` | side panels, toolbar | `#f7f8f9` | `#252c33` |
| `--panel-border` | panel lines, buttons | `#c5ccd3` | `#3d4650` |
| `--control` | buttons, tabs, menus | `#fff` | `#2f3740` |
| `--hover` | palette item under the pointer | `rgba(0, 0, 0, 0.06)` | `rgba(255, 255, 255, 0.06)` |
| `--hex` | level 0 tile | `#fbfaf6` | `#2f3740` |
| `--hex-level-1` | level 1 tile | `#d9e6f6` | `#34507a` |
| `--hex-edge` | tile outline | `#39424b` | `#5d6874` |
| `--grid` | empty grid lines | `rgba(40, 60, 80, 0.14)` | `rgba(255, 255, 255, 0.07)` |
| `--level-shadow` | shadow under level 1 | `rgba(0, 0, 0, 0.28)` | `rgba(0, 0, 0, 0.5)` |
| `--bed` | track bed | `#454b52` | `#7d8792` |
| `--rail` | rails | `#aeb5bd` | `#d0d6dc` |
| `--flex-bed` | flex track bed | `#2b8a7e` | `#3f9e91` |
| `--flex-rail` | flex track rails | `#a8d8cf` | `#c3ebe4` |
| `--joint` | piece joints | `#1d2228` | `#e6ebf0` |
| `--select` | selection | `#1f5fbf` | `#5a9bf0` |
| `--on-select` | text on the selection colour | `#fff` | `#0f1720` |
| `--label-halo` | outline around canvas labels | `#fff` | `#1b2127` |
| `--blocked` | blocked drop, overlap | `#d33` | `#ff5a5a` |
| `--steep` | steep ramp | `#8f6c00` | `#e0b43c` |
| `--end-open` | open track end | `#e8790c` | `#ff9a2e` |
| `--end-mismatch` | mismatched end | `#d11` | `#ff4d4d` |
| `--notice` | notice box | `#fff8e6` | `#3a3320` |
| `--notice-border` | notice box edge | `#e8b04a` | `#8a6d2a` |
| `--text` | text | `#1b2026` | `#e6ebf0` |
| `--muted` | secondary text | `#56606a` | `#9aa5b1` |
