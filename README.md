<!-- SPDX-License-Identifier: Apache-2.0 -->

# Bartl

**Operational expertise, built in.**

An administrator who knows an application inside out has just as much to gain from Bartl as someone encountering it for the first time.

Even an expert has to translate that knowledge into working procedures, implement automation, coordinate dependencies, handle failures, test recovery and maintain all of that across releases.

**Why should every organization operating the same application have to do that work independently?**

Bartl does that work once and maintains it across releases. A Bartl package combines the application with the automation and tested procedures needed to operate it.

**And why should an administrator have to learn an entirely different operating model for every application?**

Applications differ enormously in how they store data, interact with other systems and recover from failure. The decisions an administrator needs to make are remarkably similar.

Bartl gives applications a common operating model while preserving the application-specific expertise needed to implement it.

**Learn to operate one Bartlized application. Know how to approach operating them all.**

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

You decide **what, where and when**. The application knows **how**.

## How Bartl delivers on its promise

Most applications already know how to initialize themselves, migrate their data and perform backups. What they often leave to the administrator is deciding which operations to perform, in which order and under which conditions.

Bartl makes those decisions and their execution part of the application.

### One startup procedure

Installation, recovery and upgrades all use the same startup procedure. Here's what happens on an ordinary start:

```
local = observe_local_state()
if not local.exists:
    backup = observe_backup()
    if backup.exists:
        restore(backup)
native_start()
await_native_success()
serving()
```

The application uses existing data, restores missing data from backup or initializes itself when neither exists. Its native startup performs any necessary supported migrations.

A failed check never counts as proof that data is absent. If you [explicitly request recovery](docs/application-contract.md#installation-and-initialization), the application never initializes from scratch.

Now consider upgrading an application by installing a newer version on fresh infrastructure.

The application restores its data from backup and performs the necessary migrations during startup.

**You've just exercised the recovery procedure you'll need when disaster strikes.**

## Explore Bartl

| I want to…                                         | Start here                                                                                                                                                                 |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Understand why Bartl works this way                | [Operating philosophy](docs/philosophy.md)                                                                                                                                 |
| See what a Bartlized application must do           | [Application contract](docs/application-contract.md)                                                                                                                       |
| Explore implementations                            | [Forgejo](https://github.com/bartlapp/bartl-forgejo) and [Paperless](https://github.com/bartlapp/bartl-paperless)                                                          |
| Prepare a workstation or take over an installation | [Operator manual](docs/operator-manual.md)                                                                                                                                 |
| Operate a service                                  | [Add a service](docs/operator-manual.md#add-a-service) or [work with an existing service](docs/operator-manual.md#work-with-a-service)                                     |
| Understand what defines an installation            | [Installation contract](docs/installation-contract.md)                                                                                                                     |
| Read or change `installation.yaml`                 | [Record reference](docs/installation-reference.md), [schema](schemas/installation.schema.json) and [validation](docs/operator-manual.md#check-changes-to-installationyaml) |
| Build and qualify a package                        | [How to Bartlize an application](docs/how-to-bartlize.md)                                                                                                                  |
| See how the packages work together                 | [One installation, four services](docs/example-installation.md)                                                                                                            |

## Contributing

See the [contribution guide](CONTRIBUTING.md) to work on [bartl.app](https://bartl.app) and its documentation.

## License

Code is licensed under Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Website prose is licensed under CC BY 4.0 as stated in the site footer.
