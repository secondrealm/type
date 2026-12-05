# TYPE

TYPE is a browser-based creative tool for making typographic art by [Second Realm](https://secondrealm.art). Set words in BlockText, AlphaRealm Handrawn, or system fonts, build up text layers, and export your composition as a PNG.

[Open the live app](https://secondrealm.art/tools/type) · [Open the standalone deployment](https://type-two-eta.vercel.app/)

![TYPE editor with typography and layer controls beside the canvas](docs/type-editor.jpg)

## Run locally

Clone the repo and serve the `app/` directory with Python 3:

```sh
git clone https://github.com/secondrealm/type.git
cd type
python3 -m http.server 8000 --bind 127.0.0.1 --directory app
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Use a current browser with Canvas 2D and WOFF2 support. There is no package installation, build step, account, or backend.

To publish a copy, serve the contents of `app/` from any static web server. The app's styles, scripts, and fonts use relative paths, so it also runs from a subdirectory. Keep the license notices with any redistribution.

## Make a composition

1. Choose a canvas format. TYPE exports square at 1080 × 1080, portrait at 1080 × 1920, or landscape at 1920 × 1080.
2. Double-click canvas text or use **Edit text** to write. Add text layers with **+**, reorder them by holding and dragging in **Layers**, and drag a layer on the canvas to move it. Center guides appear as you drag.
3. Use **Typography** to set font, size, line height, letter spacing, and alignment. Select text to style individual letters or ranges. Selected letters can also be flipped horizontally or vertically.
4. Use **Color** to pick from 100 Primitives swatches for text, highlights, or the background. When you apply a highlight, you can adjust its padding together or side by side.
5. Select **Save PNG**. The PNG includes Second Realm attribution, the export timestamp, and a versioned `TYPE Project` metadata record with the canvas, fonts, colors, layout, and layer text.

## Development

The [architecture and audit notes](docs/architecture.md) map the source files, explain the browser dependencies, and describe the current limits.

Run the automated tests with Node.js 22 or newer:

```sh
node --test
```

Please include a small reproduction and your browser version when reporting a bug.

## Deployment

TYPE deploys from this repository to Vercel through the native Git integration. See [deployment and website integration](docs/architecture.md#deployment-and-website-integration) for the project settings and the public route.

## License

TYPE's application code and documentation are available under the [MIT License](LICENSE). [Primitives](https://github.com/secondrealm/primitives) is distributed under its [own MIT notice](app/primitives-LICENSE.txt). BlockText and AlphaRealm Handrawn are distributed under the [SIL Open Font License 1.1](app/fonts/OFL.txt). Arial and Times New Roman are system font choices and are supplied by the user's environment.
