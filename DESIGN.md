---
name: ScrapScrap Lead Studio
description: A city atlas at work. The crawl is a route through named places and the leads are its index.
colors:
  sheet: "#f6f8f7"
  paper: "#ffffff"
  ink: "#15222e"
  ink-2: "#41515d"
  ink-3: "#5c6b76"
  rule: "#c8d2d7"
  water: "#d2e4ee"
  water-ink: "#2b4759"
  water-rule: "#9fbdcd"
  blue: "#1b4d70"
  road: "#f0c02e"
  park: "#2c6a43"
  route: "#a9252c"
  row-wash: "#eaf2f6"
typography:
  display:
    fontFamily: "\"Cormorant Garamond\", \"Times New Roman\", serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.1
  headline:
    fontFamily: "\"Cormorant Garamond\", \"Times New Roman\", serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.1
  title:
    fontFamily: "\"Cormorant Garamond\", \"Times New Roman\", serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.1
  place:
    fontFamily: "\"Cormorant Garamond\", \"Times New Roman\", serif"
    fontSize: "1.2em"
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "\"Lora\", Georgia, serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "\"Lora\", Georgia, serif"
    fontSize: "0.8667rem"
    fontWeight: 600
    lineHeight: 1.5
  mono:
    fontFamily: "\"JetBrains Mono\", ui-monospace, \"Cascadia Mono\", Consolas, monospace"
    fontSize: "0.8667em"
    fontWeight: 400
    letterSpacing: "0"
    fontFeature: "\"zero\" 1"
  log:
    fontFamily: "\"JetBrains Mono\", ui-monospace, \"Cascadia Mono\", Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  sm: "2px"
  round: "50%"
spacing:
  gutter: "clamp(1rem, 3vw, 2.5rem)"
  control-gap: "0.5rem"
  field-gap: "0.75rem"
  block: "1.25rem"
components:
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0.4rem 1rem"
    height: "2.5rem"
  button-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0.4rem 1rem"
    height: "2.5rem"
  button-primary-hover:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.paper}"
  button-stop:
    backgroundColor: "{colors.route}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
  button-stop-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button-danger:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.route}"
    rounded: "{rounded.sm}"
  button-danger-hover:
    backgroundColor: "{colors.route}"
    textColor: "{colors.paper}"
  button-small:
    padding: "0.2rem 0.65rem"
    height: "2rem"
    typography: "{typography.label}"
  button-wide:
    width: "100%"
    height: "2.875rem"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0.4rem 0.65rem"
    height: "2.5rem"
  sign:
    backgroundColor: "{colors.paper}"
    size: "0.7rem"
  sign-live:
    backgroundColor: "{colors.road}"
    rounded: "{rounded.round}"
  log:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.log}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 0.9rem"
  table-head:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "0.65rem 0.85rem"
  table-row-hover:
    backgroundColor: "{colors.row-wash}"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    width: "min(32rem, 100vw)"
  notice:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0.6rem 1rem"
---

# Design System: ScrapScrap Lead Studio

## Overview

**Creative North Star: "The Working Atlas"**

Lead Studio reads like a street atlas that is in use. The crawl is a route being travelled through named cities, and the lead list below it is the gazetteer index for that route. The page is a cool white map sheet printed in blue-black ink. One pale water-blue field holds the whole crawl region, and one road yellow mark shows the single thing that is live right now.

The system is light only (`color-scheme: light`). It replaced a dark scraper dashboard and refuses that look: no dark panels, no KPI cards, no neon, no tinted capsule badges. Rank comes from weight, italic and ruled lines more than from size. Surfaces are flat and separated by 1px hairlines. Corners are square, with a 2px radius at most.

It is plain HTML, CSS and JavaScript with no build step and no CDN. Fonts are self-hosted, so the Studio works offline. The server sends a `default-src 'self'` content security policy, so nothing here may depend on inline `style` attributes or inline scripts. Every look lives in a class in `app.css`.

**Key Characteristics:**
- Light map sheet, blue-black ink, one water-blue field for the crawl region.
- Road yellow marks the one live thing and nothing else.
- Statuses are drawn legend signs plus plain text, never pills.
- City names are set as cartographic lettering in Cormorant Garamond italic.
- Hairline rules, flat surfaces, 2px corners.
- Columns never move. Only their contents change.

## Colors

A cool, quiet map palette: white paper, blue-black ink, one water blue, and three saturated map colors that each carry one meaning.

### Primary
- **Atlas Ink** (`ink`): all text, every structural border, the primary button fill, the sort and disclosure triangles. The page is drawn in this one ink.
- **Chart Blue** (`blue`): links, the focus outline, the text caret, the primary button on hover, the "contacted" sign, and Studio lines in the log.

### Secondary
- **Road Yellow** (`road`): the live crawl only. It fills the live sign in the top bar, the moving stretch of the route strip and its city point. It is also the text selection color. It never fills a button, a badge or a heading.
- **Park Green** (`park`): visited and checked. Visited city points on the route, the "Email checked" sign, and a passing email check result.
- **Route Red** (`route`): stop, delete and failure. The Stop button, the Delete lead button, error text, error log lines and the failed notice.

### Neutral
- **Map Sheet** (`sheet`): the page background, the table head and the editor footer.
- **Paper** (`paper`): raised reading surfaces: top bar, inputs, the log, the table and the editor sheet.
- **Ink 2** (`ink-2`): secondary text such as hints, the product subtitle and the second line of a table cell.
- **Ink 3** (`ink-3`): quiet text, placeholders, input borders at rest, and the idle sort triangle.
- **Rule** (`rule`): light dividers between table rows and inside the editor, and the loading bars.
- **Water** (`water`): the background of the whole crawl region, and the ring around the live route point.
- **Water Ink** (`water-ink`): hints and quiet text when they sit on Water. Plain `ink-3` is not used on Water.
- **Water Rule** (`water-rule`): dividers on Water, and the border of a disabled input.
- **Row Wash** (`row-wash`): table row hover and focus. It is written as a literal value in `app.css`, not as a custom property.

### Named Rules
**The One Live Thing Rule.** Road yellow means the crawl is running. It appears in two places only: the sign in the top bar and the live stretch of the route. If nothing is running, nothing on the page is yellow.

**The Legend Sign Rule.** A status is a small drawn mark followed by plain ink text. The mark has its own shape, so color is never the only cue. A status is never a tinted pill with text in the same hue.

**The Water Field Rule.** Water blue belongs to the crawl region as one unbroken band. It is not used as a card fill, a badge fill or a hover color anywhere else.

## Typography

**Display Font:** Cormorant Garamond (fallback Times New Roman, serif). Self-hosted, weights 300 to 700, roman and italic.
**Body Font:** Lora (fallback Georgia, serif). Self-hosted, weights 400 to 700, roman and italic.
**Mono Font:** JetBrains Mono (fallback ui-monospace, Cascadia Mono, Consolas). Self-hosted. Data only.

Cormorant carries names and headings, Lora carries everything a person reads or clicks, and JetBrains Mono is kept for literal data: emails, phone numbers, URLs, page numbers and the engine log. `font-synthesis: none` is set, so only real weights and italics render.

### Hierarchy
- **Display** (600, 2.25rem, line-height 1.1): the Leads heading. Drops to 1.875rem under 54rem.
- **Headline** (600, 1.875rem, line-height 1.1): the Crawl and Route headings and the editor title. The product name in the top bar uses the same size at weight 700 with -0.01em tracking, and 1.625rem under 54rem.
- **Title** (600, 1.375rem): group headings inside the editor. The empty-state heading is 1.625rem.
- **Place** (Cormorant italic 600, 1.2em, line-height 1.15; 1.5rem on the route strip): city names, set like lettering on a map.
- **Body** (400, 0.9375rem, line-height 1.5): all running text and control text. Buttons and table names use weight 600.
- **Label** (600, 0.8667rem, line-height 1.5): field labels, table heads, small buttons. Hints use the same size at weight 400.
- **Mono** (400, 0.8667em of the surrounding text, ligatures off, slashed zero on, tracking 0): inline data. The log is 0.8125rem at line-height 1.6.

### Named Rules
**The Smaller Mono Rule.** JetBrains Mono has a taller x-height and wider capitals than Lora. It is always set at 0.8667em of the text around it so a mixed line keeps one visual size. Never set mono at the body size.

**The Data Only Rule.** Mono is for values a person might copy or compare character by character. Labels, headings, buttons and statuses are never mono.

## Layout

The page is three full-width bands stacked in one column: the top bar, the crawl region, and the lead index. There is no outer container and no max width. Each band is padded at the sides by one fluid gutter (`clamp(1rem, 3vw, 2.5rem)`).

- **Crawl region:** two columns, the target form at `minmax(19rem, 25rem)` and the watch area filling the rest, with a column gap of `clamp(1.5rem, 4vw, 3.5rem)`. The form itself is a two-column field grid (0.9rem by 0.75rem gaps). The log fills the height left under the route strip, with a 15rem floor.
- **Lead index:** a filter row of one wide search field plus six equal selects (0.6rem gap), then a fixed-layout table with set column widths (23, 15, 7, 9, 22, 13, 11 percent) and a 60rem minimum that scrolls sideways inside its frame.
- **Editor:** a side sheet `min(32rem, 100vw)` wide with a fixed header, a scrolling two-column body, and a fixed footer.
- **Rhythm:** 0.5rem between controls in a row, 0.75rem to 1rem between fields, 1.25rem between blocks, 1.75rem to 2.25rem of band padding at the top and 2rem to 3rem at the bottom.
- **Breakpoints:** at 68rem the filters become three columns with search on its own row. At 54rem the crawl region becomes one column. At 34rem the filters become two columns, the editor body one column, and the table drops to three columns (business, email, status) with no minimum width.

**The Fixed Column Rule.** Table columns have set widths and long values end in an ellipsis. Data loading, sorting and filtering change what is in a column, never where the column sits.

## Elevation & Depth

The system is flat. Depth comes from tone (Sheet, Paper, Water) and from 1px ink hairlines, not from shadows. Only things that float over the page cast a shadow.

**Shadow Vocabulary**
- **Sheet edge** (`-1.5rem 0 3rem -1.5rem rgb(21 34 46 / 0.35)`): the editor side sheet, with a `rgb(21 34 46 / 0.4)` backdrop behind it.
- **Notice lift** (`0 0.6rem 1.5rem -0.4rem rgb(21 34 46 / 0.45)`): the short message that appears at the bottom of the screen.
- **Live ring** (`0 0 0 3px` Water, then `0 0 0 4.5px` Ink): a drawn double ring around the live route point. It is a mark, not a shadow.

**The Flat Sheet Rule.** Anything that stays in the page flow has no shadow. Bands, the log, the table and inputs are told apart by fill and hairline only.

## Shapes

Square and ruled. Every box with a radius uses 2px: buttons, inputs, the log, the table frame, the copy button, the notice. Nothing is pill shaped. Full circles are kept for drawn marks: route points and the round legend signs.

Borders are 1px. Ink borders mark structure (band edges, buttons, the log, the table frame, the sheet header and footer). Rule borders mark light divisions inside a surface. Legend signs and route marks use a heavier 1.5px ink line so they read as drawn.

Small triangles are drawn with CSS borders for sort direction and for the disclosure marker. The copy button holds one inline SVG icon drawn with a 1.5px stroke in the current text color. There are no icon fonts and no emoji.

## Components

### Buttons
Plain ruled boxes that invert on hover.
- **Shape:** 2px radius, 1px ink border, 2.5rem minimum height, padding 0.4rem by 1rem, weight 600, no wrapping.
- **Default:** Paper fill with ink text. Hover swaps to ink fill with paper text.
- **Primary:** ink fill with paper text. Hover turns fill and border Chart Blue. One per region: Start crawl, Save changes.
- **Stop:** Route Red fill and border with paper text. Hover turns ink. It takes the place of Start crawl while a crawl runs.
- **Danger:** Paper fill with Route Red border and text. Hover fills Route Red with paper text.
- **Sizes:** small is 2rem high at label size. Wide is full width, 2.875rem high, at 1rem.
- **States:** active moves down 1px. Disabled is 50 percent opacity with a not-allowed cursor and no hover change. Transitions are 160ms on color only.
- **Link button:** no box. Chart Blue underlined text (1px line, 0.18em offset) that turns ink on hover. Used for city suggestions and small inline actions. A pressed suggestion is weight 600 with a 2px underline.

### Inputs
- **Shape:** full width, 2.5rem minimum height, padding 0.4rem by 0.65rem, 2px radius, Paper fill, 1px Ink 3 border.
- **States:** hover turns the border ink. Focus turns it Chart Blue with the 2px Chart Blue outline flush to the edge. Disabled is transparent with a Water Rule border and Water Ink text.
- **Select:** native appearance removed, with a small ink chevron at the right.
- **Textarea:** 5.5rem minimum height, resizes vertically.
- **Checkbox:** 1.1rem square, ink accent, label to the right.
- **Field:** label above the control with a 0.3rem gap. Data fields (email, phone, URL) add the mono class.

### Legend signs
The status vocabulary. Each sign is a 0.7rem mark with a 1.5px ink border, followed by a 0.5rem gap and plain text.
- **Idle and New:** hollow circle.
- **Live:** circle filled Road Yellow.
- **Email checked:** circle filled Park Green.
- **Contacted:** square filled Chart Blue.
- **Needs review:** hollow diamond with a 2.5px line.
- **Phone only:** hollow square.
- **Do not contact:** Route Red cross with no border. The top bar also uses it for a failed crawl or an unreachable server.

### Route strip (signature)
Target cities as points on one road line. Each city is a 1.25rem ringed point on a 0.7rem double-ruled road, with the city name in Place italic below and a small detail line under it.
- **Planned:** Paper road, Paper point.
- **Live:** the road is a Road Yellow and ink dash pattern that travels left to right (1.1s linear loop). The point is Road Yellow with the live ring. Its detail line is ink.
- **Visited:** ink road, Park Green point.
- **Empty or overflow:** a plain Water Ink line of text with no road.

### Engine log
A Paper box with a 1px ink border, in the log mono style. Lines wrap. Error lines are Route Red and Studio lines are Chart Blue. It scrolls inside its own box and is keyboard focusable.

### Lead table
- **Frame:** Paper with a 1px ink border and 2px radius. It scrolls sideways when narrow.
- **Head:** Sheet fill, label type, ink bottom border. Sortable heads are buttons with a small triangle that darkens and grows when active and flips for ascending.
- **Rows:** Rule divider, Row Wash on hover and focus, pointer cursor. The whole row opens the editor.
- **Cells:** business name at weight 600 with a smaller Ink 2 second line. Numbers are right aligned with tabular figures. Emails are mono with a 1.75rem copy button whose border appears on hover.
- **Loading:** three rows of Rule colored bars that pulse. **Empty:** a centered display heading and one sentence, no illustration.

### Top bar
Paper with an ink bottom border. Product name on the left, the crawl state (legend sign plus weight 600 text) on the right. The state is always visible.

### Editor sheet
A dialog that slides in from the right over 240ms. Ink left border, the sheet edge shadow, a dimmed backdrop. Header and footer are ruled in ink. The footer is Sheet colored with Delete on the left and Cancel and Save on the right.

### Notice
A short ink box with paper text at weight 600, centered at the bottom of the screen. Route Red when it reports a failure.

### Motion
One easing curve, `cubic-bezier(0.16, 1, 0.3, 1)`. Color changes take 160ms, row hover 120ms, the sheet 240ms. The only looping motion is the live road and the loading pulse. With reduced motion on, all animation and transitions are off.

## Do's and Don'ts

### Do:
- **Do** keep the theme light. `color-scheme` is `light` and there is no dark variant.
- **Do** use Cormorant Garamond for headings and place names, Lora for body and controls, and JetBrains Mono for data only.
- **Do** set mono at 0.8667em of the text around it, with ligatures off.
- **Do** show a status as a legend sign with its own shape plus plain ink text.
- **Do** keep Road Yellow for the one live thing: the running sign and the live stretch of the route.
- **Do** separate surfaces with fill and 1px hairlines, and keep corners at 2px.
- **Do** put every style in a class in `app.css`. The page runs under `default-src 'self'` with no build step and no CDN.
- **Do** keep the 2px Chart Blue focus outline on every control, and keep the reduced-motion rule.
- **Do** write labels that say only what the engine did, in plain words.

### Don't:
- **Don't** add a dark theme, dark panels or KPI cards.
- **Don't** use neon or glowing colors, gradients as decoration, or colored drop shadows.
- **Don't** make tinted pill badges with text in the same hue as the fill.
- **Don't** use Road Yellow for buttons, headings, highlights or anything that is not live.
- **Don't** use Water blue outside the crawl region.
- **Don't** use emoji, icon fonts or glyph characters as icons.
- **Don't** write inline `style` attributes or inline scripts, and don't load anything from another host.
- **Don't** add shadows to anything that sits in the page flow.
- **Don't** round corners past 2px or make any control pill shaped.
- **Don't** put private data, real leads or personal details in examples, docs or screenshots. The repository is public.
