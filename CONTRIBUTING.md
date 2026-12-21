<!-- SPDX-License-Identifier: Apache-2.0 -->

# Maintaining bartl.app

Report issues and submit changes on [GitHub](https://github.com/bartlapp/bartl-app). For changes to an application, use its package repository. To build and qualify a package, see [How to Bartlize an application](docs/how-to-bartlize.md).

## Where to edit

Astro renders the English documents directly. Change the source, not a second copy of the page.

| Content                          | Source                                                                                                                                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Homepages                        | `src/content/landing.ts`, `src/components/ServiceHomepage.astro`                                                                                                                                  |
| Approach `/en/derivation/`       | [Operating philosophy](docs/philosophy.md)                                                                                                                                                        |
| Contract `/en/spec/`             | [Application contract](docs/application-contract.md)                                                                                                                                              |
| Installation `/en/installation/` | [Installation contract](docs/installation-contract.md)                                                                                                                                            |
| Article layout and navigation    | `src/components/DocumentArticle.astro` (level-two headings form the contents list)                                                                                                                |
| Interactive startup example      | [Startup decision](docs/application-contract.md#startup-decision) for the algorithm; `src/content/startup-code.ts` and `src/components/InteractivePseudoCode.astro` for highlighting and captions |
| Legal pages                      | `src/legal/`                                                                                                                                                                                      |
| German documentation redirects   | `src/pages/de/`, `src/components/DocumentationRedirect.astro`                                                                                                                                     |

## What belongs on the site

Show why an operator needs application-specific knowledge, how a package uses native tools to supply it, and why existing and restored data follow the same startup and migration path. Use replacement as an example. Keep provider exit, procurement, fleet economics, service organization and consulting out of this explanation.

Explain the [division of responsibilities](docs/application-contract.md#responsibility-boundaries) without redefining it. Distinguish examples from results verified for a particular release. Follow the [documentation ownership rules](AGENTS.md#documentation-ownership) in website copy and package instructions.

Keep technical documentation in English. Label English links on the German homepage. Translate the landing and legal pages, not the contracts. Preserve old German routes and their fragment mappings, excluding redirects from the sitemap and language alternates. Keep the two legacy German Markdown files as links only: GitHub cannot redirect those paths.

[The German operating story](design/operating-story.html) is a standalone design example outside the build. Open it locally with JavaScript enabled (`open design/operating-story.html` on macOS). Check all six frames with the buttons or arrow keys, including on narrow screens, before considering it for the homepage. It uses the installed Inter font after `npm ci` and otherwise falls back to system fonts.

## Develop and publish

Use the Node.js version in `.nvmrc`, as CI does. In the repository root:

```sh
npm ci
npm run dev      # http://localhost:4321
```

Stop the development server before checking the production build:

```sh
npm run build    # generates dist/
npm run preview
```

Stop the preview with `npm run preview -- stop`.

| Change                            | Check                                                                                                                                                                                                    |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Installation schema or validator  | `npm run test:installation`                                                                                                                                                                              |
| Operator or integration procedure | `node --test tests/operator-manual.test.mjs tests/integration/*.test.mjs` (local fixtures, no live credentials). See [integration tests](tests/integration/README.md) for prerequisites and live checks. |
| Dependencies                      | `npm audit`, build, installation tests, then inspect the rendered pages and exercise the startup example                                                                                                 |

Preserve Markdown line breaks and HTML spacing when changing Astro's `unified()` processor, `remark-breaks` or compression. Keep the scoped `postcss-selector-parser` override until `@tailwindcss/typography` replaces its vulnerable 6.0.10 pin (GHSA-rj75-hqrm-r3gf) with a patched version.

After authorized integration, `.github/workflows/deploy.yml` publishes to GitHub Pages. Verify the deployed revision at [bartl.app](https://bartl.app), including the English documentation, German entry links and legacy redirects.
