<!-- SPDX-License-Identifier: Apache-2.0 -->

# Bartl

**Deliver the application with the knowledge to operate it.**

An administrator who knows Keycloak inside out has just as much to gain from Bartl as someone encountering it for the first time.

Even an expert has to translate that knowledge into working procedures, implement automation, coordinate dependencies, handle failures, test recovery and maintain all of that across releases.

**Why should every organization operating the same application have to do that work independently?**

Bartl does that work once, maintains it and delivers it alongside the application.

## What you gain

- **Less engineering work.** Operating procedures come with the application.
- **Repeatability.** The same procedures execute on every installation.
- **Recoverability.** Recovery is an integral capability of the application.
- **Transferability.** Operating knowledge travels with the software.
- **Confidence.** Operating procedures are exercised against actual releases.

Expertise is still valuable. Bartl makes its results reusable.

## The Bartl promise

A Bartlized application comes with the capability to operate it throughout its lifetime.

| You want to… | A Bartlized application…                                 |
| ------------ | -------------------------------------------------------- |
| Install it   | Initializes itself.                                      |
| Start it     | Recognizes and uses its existing data.                   |
| Stop it      | Stops safely and preserves its data.                     |
| Back it up   | Produces a consistent, verifiable recovery point.        |
| Recover it   | Reconstructs itself from backup on fresh infrastructure. |
| Upgrade it   | Performs the necessary supported data migrations.        |
| Hand it over | Takes its operating knowledge with it.                   |

You decide **what, where and when**. The application knows **how**.

## One startup procedure

The application uses existing data. On an empty target, it restores the latest verified backup. It initializes only if no backup store is configured or a successful lookup finds no backup. If it can't read the data or verify the backup, it reports the error instead of starting empty.

To upgrade [Bartlized Keycloak](https://github.com/bartlapp/bartl-keycloak) on a fresh target, the package restores the database with PostgreSQL's tools. Keycloak runs its normal migrations at startup. **Upgrading this way also exercises recovery.**

You supply the infrastructure, configuration and credentials. Before switching over, verify the service and prevent the old installation from accepting writes.

The [application contract](docs/application-contract.md) sets the standard. The [Keycloak release records](https://github.com/bartlapp/bartl-keycloak/releases) show exactly what was tested.

## Explore Bartl

| I want to…                                         | Start here                                                                                                                             |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Understand why Bartl works this way                | [Operating philosophy](docs/philosophy.md)                                                                                             |
| Prepare a workstation or take over an installation | [Operator manual](docs/operator-manual.md)                                                                                             |
| Operate a service                                  | [Add a service](docs/operator-manual.md#add-a-service) or [work with an existing service](docs/operator-manual.md#work-with-a-service) |
| Understand `installation.yaml`                     | [Installation contract](docs/installation-contract.md) and [schema](schemas/installation.schema.json)                                  |
| Bartlize an application                            | [Start a new implementation](docs/application-contract.md#start-a-new-implementation)                                                  |
| See how the packages work together                 | [ACME reference installation](records/reference-installation/README.md)                                                                |

## Working with this repository

### Validate an installation record

Use this checkout at the same revision as the installation procedures. Install the locked dependencies once with Node.js in the `engines.node` range from [package.json](package.json). An already installed supported patch version suffices; `.nvmrc` pins development and CI only.

```sh
npm ci
```

Validate the selected record after configuration changes:

```sh
npm run validate:installation -- /absolute/path/installation.yaml
```

Expect `Central installation record is valid offline.` The [validator](docs/installation-contract.md#schema-and-validation-boundaries) reads the record without changing it. Check package settings, credentials, live resources and deletion authority separately.

### Website maintenance

This repository also builds [bartl.app](https://bartl.app). See [Contributing](CONTRIBUTING.md) for source files, editorial conventions, testing and publication.

### License

Code is licensed under Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Website prose is licensed under CC BY 4.0 as stated in the site footer.
