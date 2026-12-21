<!-- SPDX-License-Identifier: Apache-2.0 -->

# Bartl

**Deliver the application with the knowledge to operate it.**

Which processes must stop for a backup? Which must keep running? How do you know the restored service works? You shouldn't have to rediscover the answers for every installation.

A Bartl package turns that knowledge into code and instructions. It runs the application's own tools in the right order and checks the result.

## The Bartl promise

You should be able to operate a Bartlized application without becoming an expert in its internals. You choose the release, destination and timing. You supply the infrastructure, configuration and credentials, and decide when to switch production traffic.

The [application contract](docs/application-contract.md) sets this standard. Check each release for the operations and configurations it supports.

| Task               | What the package does                                                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Install or restart | Uses existing data. On an empty target, restores the latest verified backup or initializes if there's no backup or no store configured. |
| Stop               | Finishes or safely ends background work, stops dedicated components and keeps the data.                                                 |
| Back up            | Captures the data that belongs together as one verifiable recovery point.                                                               |
| Recover            | Rebuilds the application on fresh infrastructure using the release, backup and separately held configuration and keys.                  |
| Upgrade            | Runs the supported migrations during startup, whether the data was already there or just restored.                                      |
| Hand over          | Gives another administrator the instructions and checks to operate the service without the original installer or private tools.         |

If a data check or backup lookup fails during startup, the package reports the error instead of starting with an empty database.

## One startup procedure

To upgrade [Bartlized Keycloak](https://github.com/bartlapp/bartl-keycloak) on a fresh target, the package restores the database with PostgreSQL's tools. Keycloak runs its normal migrations at startup. **Upgrading this way also exercises recovery.**

You still need to verify the service and prevent the old installation from accepting writes before switching over. The [Keycloak release records](https://github.com/bartlapp/bartl-keycloak/releases) show exactly what was tested.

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
