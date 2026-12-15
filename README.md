<div align="center">

# <img src="docs/mark.png" alt="" width="32" height="32" align="absmiddle"> Snipraft

**Turn screenshots into a visual brief for your coding agent.**

[**Try&nbsp;the&nbsp;demo&nbsp;→**](https://zwenpeng.github.io/snipraft/)&nbsp;·&nbsp;[Download&nbsp;HTML](https://github.com/Zwenpeng/snipraft/releases/latest/download/snipraft.html) &emsp; [Example&nbsp;ZIP](https://github.com/Zwenpeng/snipraft/releases/download/v1.0.0/example.zip)&nbsp;·&nbsp;[简体中文](docs/zh.md)

[![Build and browser tests](https://github.com/Zwenpeng/snipraft/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Zwenpeng/snipraft/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Zwenpeng/snipraft?color=6741dd)](https://github.com/Zwenpeng/snipraft/releases/latest)
[![MIT license](https://img.shields.io/badge/license-MIT-6741dd)](LICENSE)

[![Three screenshot crops become one page. Keep the navigation, edit the hero and reuse the card layout.](docs/hero.webp)](https://zwenpeng.github.io/snipraft/)

</div>

Keep the navigation from one screenshot, change the hero button from another and borrow the card layout from a third. Snipraft packages your layout, crops and per-region notes in a ZIP. Everything runs in your browser, with no account or API key.

## Try it in three minutes

[Open the demo](https://zwenpeng.github.io/snipraft/) or download **snipraft.html** and open it offline in a desktop browser. To run a local server with Node.js 22+, use the command below and open the printed address.

```sh
npx --yes https://github.com/Zwenpeng/snipraft/releases/download/v1.0.0/snipraft-1.0.0.tgz
```

1. Start with the included synth shop. Select **02 Hero section**, choose **Modify**, click a color and edit the note. The locked header stays put.
2. Click **Export brief → Download ZIP**. Unpack it into a project folder such as `design/`.
3. Give a coding agent that can read local files this request.

> Read design/BRIEF.md and design/layout.json. Inspect design/layout.png and the numbered crops. Implement the page with our existing components. Keep the navigation, make the hero button open a playable demo and stack the cards on mobile. Test the result at desktop and phone widths.

For your own page, use **File → New blank board**. Drop or paste PNG, JPEG or WebP screenshots. Draw a crop, add it to the board and repeat. Change the board size in the toolbar.

![Snipraft editor with three sources, a composed synth shop and instructions for the hero](docs/editor.png)

## What travels with the design?

| What you want to convey | Where the agent sees it |
| --- | --- |
| How pieces fit together | Clean `layout.png` and numbered `map.png` |
| Which part of each source matters | Original-resolution `crops/01.png`, `02.png`, … |
| What to keep, use as inspiration, change or omit | [BRIEF.md from the demo](docs/BRIEF.md) |
| Exact geometry, stacking order, notes and locks | `layout.json` in back-to-front order, origin at top left |

[View the actual numbered export](docs/map.png). A star on the map means locked. **Remove** tells the agent what to omit. The trash button actually deletes the layer.

A single screenshot shows the current pixels. A text prompt describes intent. Snipraft links each instruction to a specific crop in a new composition. Your agent still writes the code. Snipraft never connects to an agent or sends a prompt on your behalf.

## Working on another iteration

- **Save project** downloads an editable `.snipraft.json` with full source images. Reopen it from **File**. Save before closing. There is no autosave.
- Drag a layer to snap it to neighbors. Hold Alt for free movement. Use arrows for one pixel, Shift + arrows for ten. Drag the background to pan, scroll to zoom and press F to fit.
- Use the corner grips to stretch a layer, or **Fit width** to restore source proportions at artboard width. Recropping preserves the destination rectangle.
- Use Ctrl/Cmd + Z to undo, add Shift to redo, D with Ctrl/Cmd to duplicate and S with Ctrl/Cmd to save. Click the lock to freeze edits on a layer. A lock communicates a constraint to an agent but cannot enforce its behavior.

## Data and limits

The standalone editor works offline. The optional Node launcher only serves the bundled page on loopback. No telemetry, remote fonts, uploads or server storage. Normal downloads use your browser's download settings.

**Review the ZIP before sharing.** It includes every crop, even covered layers and regions tagged Remove, plus your notes. Unselected pixels and original filenames are excluded from the ZIP. A full-image selection naturally includes the whole image. Never share an editable project unless you intend to share the complete sources. Use images you have permission to share.

One project contains one fixed-size artboard in a pannable workspace, up to 40 sources and 100 layers. Artboards range from 100 × 100 to 4096 × 8192 px. Inputs are capped at 24 MB, 24 megapixels and 16,384 px per side. Decoded PNG data is capped at 30 MB per source. Total limits are 64 megapixels of references and 96 megapixels of crops. Large exports can require substantial browser memory. Animated inputs are flattened. Desktop is recommended for precise editing.

## Develop

```sh
npm ci
npm run build
npm start
```

Run `npm test` for model tests and `npm run smoke` for the browser workflow with Chrome installed. See [Contributing](CONTRIBUTING.md) for details.

[MIT](LICENSE) · [Bundled dependency license](THIRD_PARTY.md) · [Changelog](CHANGELOG.md)
