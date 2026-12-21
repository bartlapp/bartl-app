<!-- SPDX-License-Identifier: Apache-2.0 -->

# bartl-app

Source of [bartl.app](https://bartl.app), with English documentation and English/German landing and legal pages. Development, issues and pull requests belong on [GitHub](https://github.com/bartlapp/bartl-app).

- [Operating philosophy](docs/philosophy.md): executable operator knowledge, independently usable procedures, and ownership of operating decisions.
- [Application contract](docs/application-contract.md): required application behavior, qualification and the technical handoff for service recovery and activation.
- [How to bartlize](docs/how-to-bartlize.md): native procedures, missing coordination, package delivery and qualification.
- [Installation contract](docs/installation-contract.md): installation-record semantics, identity, protected inputs, recovery inputs and validation boundaries.
- [Installation schema](schemas/installation.schema.json): versioned shared resource structure; [resource semantics](docs/installation-contract.md#desired-configuration-and-observed-state) and [ownership rules](docs/installation-contract.md#ownership-and-deletion-authority) define its operating boundary.
- [Operator manual](docs/operator-workstation.md): workstation setup, daily native commands, adding a service and finding its selected package procedure.
- [Installation access](docs/installation-access.md): supplied-cluster registration, protected inputs, retained repositories and operator access changes.
- [ACME reference installation and qualification](records/reference-installation/README.md): one defined service composition, its qualification runbook, dated records and complete teardown.

Application repositories own their supported configurations, operator instructions, design and release evidence. Historical experiments do not govern current implementation.

For development, start with the application contract and implementation guide, then the installation contract when working with installation records and the relevant package's design, source and release evidence. For operation, start with the [Operator manual](docs/operator-workstation.md) and the selected packages' procedures with the effective installation configuration. Handover requires independently available artifacts, protected inputs and infrastructure access, not a separate installation repository or chat history. The administrator coordinates cross-application work through documented interfaces.

## Validate an installation record

Use matching retained schema and procedure revisions. Prepare this checkout once with Node.js satisfying the supported `engines.node` range in [package.json](package.json) and its locked dependencies. An already installed supported patch version suffices; `.nvmrc` is the reproducible development/CI pin, not an exact-patch prerequisite for the offline validator:

```sh
npm ci
```

Validate the selected record after configuration changes:

```sh
npm run validate:installation -- /absolute/path/installation.yaml
```

The validator is read-only and offline. It rejects duplicate YAML keys, invalid shared fields, dangling references, conflicting placements and incompatible provider/network relationships. It does not validate package-owned configuration, credentials, live infrastructure or deletion authorization. The schema describes Hetzner, Proxmox and AWS infrastructure, K3s and EKS; accepting a record does not provide provisioning support for those profiles.

## Website maintenance

Keep the philosophy and homepage focused on three subjects: the application-specific work Bartl executes using upstream procedures, the independently usable operator experience, and the shared startup/migration machinery for existing and restored data. Replacement is a short application example, not another upgrade mechanism. Do not expand this explanation into provider-exit planning, complete-service organization, procurement, fleet economics or a consulting offering. Their technical obligations remain in the contracts and their owning procedures; narrowing the explanation does not weaken them. Preserve the causal argument and distinguish illustrative services from exact-version package evidence. The standalone operating story remains an application example, not the definition of Bartl.

Maintain technical and explanatory documentation in English only. The [application contract's responsibility boundaries](docs/application-contract.md#responsibility-boundaries) are the authoritative definition of operator, package, upstream and controller responsibilities. The philosophy explains their purpose; the implementation guide applies them rather than defining another boundary. Approach, Contract, Implement and Installation render their English Markdown sources. The interactive decision uses the contract's pseudocode.

The German landing page remains an entry point with explicitly English documentation links; it does not define a separate scope. Legal translations and the standalone German design example are not technical documentation copies. Former German documentation routes redirect to their English equivalents, mapping old section anchors; exclude them from the sitemap and language alternates. The two former German Markdown paths contain links only because GitHub file URLs cannot redirect. Do not add translated requirements or abridged technical content there.

Apply the [documentation ownership rule](AGENTS.md#documentation-ownership) to every maintained source, including website copy and standing package instructions.

| Page or responsibility           | Source                                                                      |
| -------------------------------- | --------------------------------------------------------------------------- |
| Homepage                         | `src/components/ServiceHomepage.astro`, `src/content/landing.ts`            |
| Approach `/en/derivation/`       | `docs/philosophy.md`                                                        |
| Implement `/en/implement/`       | `docs/how-to-bartlize.md`                                                   |
| Contract `/en/spec/`             | `docs/application-contract.md`                                              |
| Installation `/en/installation/` | `docs/installation-contract.md`                                             |
| Shared document layout           | `src/components/DocumentArticle.astro`                                      |
| Interactive decision             | `src/components/InteractivePseudoCode.astro`, `src/content/startup-code.ts` |
| Legal content                    | `src/legal/`                                                                |
| Former German documentation URLs | `src/pages/de/`, `src/components/DocumentationRedirect.astro`               |

Astro provides static routing, shared components and Markdown rendering. The startup decision example adds client-side interaction.

### Local narrative preview

Open [the German operating-story preview](design/operating-story.html) directly in a browser (`open design/operating-story.html` on macOS, from this checkout). The six-frame visual deck follows one document service through the task, expected in-place update, reconstruction-based replacement, takeover, another provider and continued user work. Each frame has one headline, a changing diagram with recurring objects and one short caption. Use the numbered buttons, previous/next controls or left/right arrow keys; JavaScript is required for frame changes. The diagram rearranges for narrow screens. The example illustrates the agreed argument rather than reproducing it; `docs/philosophy.md` owns the explanation and the contract owns responsibility boundaries. The preview uses the installed Inter font from `node_modules` after `npm ci`, with a system-font fallback when dependencies are absent.

This standalone design candidate is outside the Astro routes and build output. It does not replace the homepage or establish implementation evidence. Review the rendered explanation before deciding whether to integrate it into the website.

## Develop and publish

Use the Node version in `.nvmrc` (at least 22.23.4 for Astro 7); CI reads the same file. Install the retained dependency tree before starting development:

```sh
npm ci
npm run dev      # http://localhost:4321
npm run build    # static build into dist/
npm run preview  # start a background server for the built site
```

When finished with the preview, stop it with `npm run preview -- stop`.

Run `npm run test:installation` after changing the schema or validator, and `node --test tests/operator-manual.test.mjs tests/reference-qualification.test.mjs` after changing operator procedures. The procedure checks use temporary fixtures without live services or credentials.

Astro 7 uses the explicit `unified()` Markdown processor with `remark-breaks` and HTML-aware whitespace compression to preserve the existing document rendering. The scoped `postcss-selector-parser` override supplies the patched 6.x parser for `@tailwindcss/typography`, whose current dependency pins vulnerable 6.0.10 (GHSA-rj75-hqrm-r3gf). Remove the override when the plugin itself selects a patched parser. After dependency changes, run `npm audit`, the build and installation-schema tests, then check the rendered pages and startup interaction; an audit result alone does not establish site compatibility.

After authorized integration on GitHub, `.github/workflows/deploy.yml` builds and publishes to GitHub Pages at `bartl.app`. Verify the deployment for the exact revision, the English documentation, German entry links and legacy redirects; local rendering alone is not publication.

## License

Code is licensed under Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Website prose is licensed under CC BY 4.0 as stated in the site footer.
