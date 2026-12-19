# Repository instructions

Before changing package configuration, lifecycle behavior, installation procedures or qualification, read:

- [README](README.md) for repository scope and entry points.
- [Application contract](docs/application-contract.md) for required behavior and qualification.
- [Operating guide](docs/how-to-bartlize.md) for general implementation and qualification method.
- [Installation contract](docs/installation-contract.md) for installation-record semantics and ownership.

These files in this checkout are authoritative for local work. Identify its Git revision and any relevant uncommitted changes; do not switch to `main` automatically. A requested exact revision takes precedence; resolve conflicting governing versions before implementation. Local changes are not evidence that the public site or released packages contain them.

## Documentation ownership

Keep durable guidance free of release-status ledgers: current package-version lists, acceptance/publication status, historical failure narratives and duplicated artifact evidence belong to their records, not philosophy, contracts, architecture, implementation guidance or standing repository instructions.

Package release records own version-specific delivery results and limitations. Integration records own the exact composition exercised and its results. Installation configuration owns the selected artifacts. Before removing an evidence copy, verify that required evidence and consequential limitations survive at their owner; preserve independently referenced evidence. Version identifiers remain appropriate for interfaces, compatibility constraints, executable selections and pinned technical sources.

State each rule once at its authoritative owner and link to it from package instructions. Keep the shortest complete, directly usable procedure: retain prerequisites, responsibility boundaries, supported scope, consequential limits and executable handoffs. Separate ordinary operation from additional qualification without breaking their dependencies. Record missing package behavior at its package owner; do not hide it by deleting necessary instructions or inventing wrappers.

Keep service capability distinct from installation tooling. Bartl packages supply executable application-specific operating knowledge; an installation tool coordinates their documented interfaces and must not supply missing application internals or become necessary for independent package operation.

Maintain technical and explanatory documentation in English only. The [contract's responsibility boundaries](docs/application-contract.md#responsibility-boundaries) own the definition; package designs justify their implementation against it. Follow the [website maintenance conventions](README.md#website-maintenance) for German entry points and legacy links, not parallel translated requirements.
