# Architecture and release audit

The standalone version was extracted from the TYPE page and its static assets in the Second Realm website. The production page uses Astro to serve its HTML. Its editor already runs as a plain browser application, so the extraction only removed Astro's script attributes, made asset URLs relative, and pointed the site footer link to Second Realm. The editor scripts, styles, swatch data, and font binaries are carried over from the website.

## Source map

| File | Responsibility |
| --- | --- |
| `app/index.html` | Editor markup, controls, canvas, and Primitives picker |
| `app/style.css` | Responsive layout, canvas overlays, and local font declarations |
| `app/app.js` | Editor state, selection, editing, layers, positioning, color, undo history, and rendering and export coordination |
| `app/composition.js` | Text editing ranges, word wrapping, layout, and fit calculations |
| `app/png-metadata.js` | UTF-8 PNG metadata chunks and checksums |
| `app/primitives.js` | The 100 bundled Primitives swatches |
| `app/fonts/` | The three custom WOFF2 files and their OFL notice |
| `test/type.test.mjs` | Dependency-free tests for standalone assets, text composition, and PNG metadata |

## Dependencies and distribution

- The editor uses Canvas 2D, browser font loading, and standard browser DOM and file APIs. Its scripts and fonts are served from the app directory.
- Site infrastructure, deployment configuration, and website assets were excluded from the extraction. External URLs are attribution links that users can choose to open.
- The files in the release were reviewed for credentials, analytics, remote API calls, and undisclosed runtime dependencies. The release contains the editor source, licensed fonts and color data, documentation, tests, and a screenshot of the standalone editor.
- The [Primitives source revision](https://github.com/secondrealm/primitives/tree/0ce9961fdc109f00694c5b3943b1ce6442da47b7) and [Second Realm Fonts source revision](https://github.com/secondrealm/fonts/tree/a3e65d4b47f6e1d95b838ba9a0d0f8f2181536ea) match the references in the original app. The font binaries are distributed unmodified with their SIL OFL notice and reserved names.

## Current limits

- Editor state and undo history are kept in memory. Save a PNG before closing or reloading the page. The editor has no project import feature, even though the PNG contains the versioned project data.
- The canvas has three fixed sizes and PNG is the export format. The editor allows up to 2,000 characters per text layer and keeps up to 100 undo entries.
- [Help Menu Ink Black](https://github.com/secondrealm/fonts/tree/8bf3b44/font/help-menu-ink) includes 381 mapped characters. Use precomposed accented letters.
- The bundled fonts cover a defined glyph set. For unsupported characters, use Arial or Times New Roman. Their availability and fallback metrics depend on the operating system and browser.
- PNG metadata is readable without the app. It contains the text of every layer along with the visual settings. Other image tools or platforms may strip it.

## Deployment and website integration

The canonical source is [secondrealm/type](https://github.com/secondrealm/type). The Vercel project is [type](https://vercel.com/secondrealms-projects/type) under the `secondrealms-projects` team.

| Setting | Value |
| --- | --- |
| Repository / production branch | `secondrealm/type` / `main` |
| Framework preset | Other |
| Root directory | `app` |
| Install and build commands | Empty |
| Output directory | `.` relative to `app` |
| App environment variables | None |
| Stable Vercel origin | [type-two-eta.vercel.app](https://type-two-eta.vercel.app/) |
| Public entry point | [secondrealm.art/tools/type](https://secondrealm.art/tools/type) |

The Second Realm website rewrites `/tools/type` to `https://type-two-eta.vercel.app/`, and `/tools/type/:asset*` to `https://type-two-eta.vercel.app/:asset*`. It serves the editor at the existing URL, including its styles, scripts, and fonts. The standalone document resolves its editor assets against `/tools/type/` on the slashless website path and relative to the document everywhere else. It keeps asset URLs in an inert template until their base is known, which prevents the browser from preloading the wrong paths. Static responses require cache revalidation.

For local work, serve `app/` and run `node --test` as described in the README. To test the app through the local website, set `TYPE_DEV_ORIGIN` in that checkout to your local TYPE server. The default points at the standalone production deployment.

Push a topic branch to get a Vercel preview, then check it in a browser and run the tests. A push to `main` deploys automatically to the stable origin. Routine app updates only need a change in this repository. The main website is deployed separately when its own routing or content changes.

For releases, tag the verified production commit using a new version and attach a fresh standalone ZIP with `app/` and the license notices. Published tags and release assets are kept as they were released.
