<!-- SPDX-License-Identifier: Apache-2.0 -->

# bartl-app

Source of [bartl.app](https://bartl.app), the bilingual website for Bartl. Development, issues and pull requests belong on [GitHub](https://github.com/bartlapp/bartl-app).

- [Operating philosophy](docs/philosophy.md): executable operator knowledge, independently usable procedures, and the same native startup and migration for existing and restored data.
- [Application contract](docs/application-contract.md): required application behavior, complete-service recovery and the additional automation goal.
- [How to bartlize and operate](docs/how-to-bartlize.md): native procedures, the selected Kubernetes package architecture, installation inputs, qualification and handover.
- [Installation schema](schemas/installation.schema.json): versioned shared resource structure; [resource and ownership rules](docs/how-to-bartlize.md#versioned-resource-contract) define its operating boundary.
- [Operator workstation setup](docs/operator-workstation.md): ordinary tools, directory context, explicit customer access selection and independently usable operator identities.
- [Reference installation walkthrough](docs/reference-installation/README.md): build three independent bases, install Restic, Keycloak, Paperless and Forgejo, exercise replacement/recovery and remove the lab using your own inputs.

Application repositories own their supported configurations, operator instructions, design and release evidence. Historical experiments do not govern current implementation.

For development, start with the contract and implementation guide, then the relevant package's design, source and release evidence. For operation, use the selected packages' procedures with the effective installation configuration. Handover requires independently available artifacts, protected inputs and infrastructure access, not a separate installation repository or chat history. Cross-application work is performed by the administrator until an installation controller exists.

## Validate an installation record

The version-1 resource graph is used by the coordinated Base/application recipes, reference walkthrough and customer template. Use their matching retained revisions together; older unversioned records require an explicit structural migration, not just a version field. From this checkout, using the Node version in `.nvmrc`:

```sh
npm ci
npm run validate:installation -- /absolute/path/installation.yaml
npm run test:installation
```

The validator is read-only and offline. It rejects duplicate YAML keys, invalid shared fields, dangling references, conflicting placements and incompatible provider/network relationships. It does not validate package-owned configuration, credentials, live infrastructure or deletion authorization. The schema describes Hetzner and AWS infrastructure, K3s and EKS; accepting a record does not provide provisioning support for those profiles.


## Website maintenance

Keep the philosophy and homepage focused on three subjects: the application-specific work Bartl executes using upstream procedures, the independently usable operator experience, and the shared startup/migration machinery for existing and restored data. Replacement is a short application example, not another upgrade mechanism. Do not expand this explanation into provider-exit planning, complete-service organization, procurement, fleet economics or a consulting offering. Their technical obligations remain in the contract and operating guide; narrowing the explanation does not weaken them. Preserve the causal argument and distinguish illustrative services from exact-version package evidence. The standalone operating story remains an application example, not the definition of Bartl.

Both languages share the homepage, navigation and four-page structure. Approach and Contract render their maintained Markdown documents and German translations. Implement renders the canonical English operating guide in both language routes, without a translated copy. The English contract is normative; the website does not maintain another account. The interactive decision uses that contract's pseudocode.

The implementation guide owns durable methods and interface requirements, not a release-status ledger. Keep package availability, acceptance, historical failures and publication progress in package release records; keep exact installation selections and composed-run results in their installation/integration records. Link those owners rather than copying their status. Version identifiers remain appropriate when they define an interface or pin technical source evidence.

| Page or responsibility | Source |
| --- | --- |
| Homepage | `src/components/ServiceHomepage.astro`, `src/content/landing.ts` |
| Approach `/derivation/` | `docs/philosophy.md`, `docs/philosophy.de.md` |
| Implement `/implement/` | `docs/how-to-bartlize.md` for both languages |
| Contract `/spec/` | `docs/application-contract.md`, `docs/application-contract.de.md` |
| Shared document layout | `src/components/DocumentArticle.astro` |
| Interactive decision | `src/components/InteractivePseudoCode.astro`, `src/content/startup-code.ts` |
| Legal content | `src/legal/` |

Astro provides static routing, shared components and Markdown rendering without a client application shell. Only the decision example needs client-side interaction. A single-binary generator was considered, but would require more custom wiring for this interaction and shared structure.

### Local narrative preview

Open [the German operating-story preview](design/operating-story.html) directly in a browser (`open design/operating-story.html` on macOS, from this checkout). The six-frame visual deck follows one document service through the task, expected in-place update, reconstruction-based replacement, takeover, another provider and continued user work. Each frame has one headline, a changing diagram with recurring objects and one short caption. Use the numbered buttons, previous/next controls or left/right arrow keys; JavaScript is required for frame changes. The diagram rearranges for narrow screens. The example illustrates the agreed argument rather than reproducing it; `docs/philosophy.de.md` remains authoritative. The preview uses the installed Inter font from `node_modules` after `npm ci`, with a system-font fallback when dependencies are absent.

This standalone design candidate is outside the Astro routes and build output. It does not replace the homepage or establish implementation evidence. Review the rendered explanation before deciding whether to integrate it into the website.

## Develop and publish

Use the Node version in `.nvmrc`.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static build into dist/
npm run preview  # serve the build locally
```

After authorized integration on GitHub, `.github/workflows/deploy.yml` builds and publishes to GitHub Pages at `bartl.app`. Verify the deployment for the exact revision and the live bilingual result; local rendering alone is not publication.

## License

Code is licensed under Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Website prose is licensed under CC BY 4.0 as stated in the site footer.
