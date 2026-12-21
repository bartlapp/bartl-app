<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# What defines an installation?

Imagine your entire production environment is gone.

You have the application packages. You have the backups. You have suitable infrastructure.

**Would you know what to rebuild?**

Which applications? Which versions? With which configuration? How were they connected? Where are their backups? Which credentials and keys do you need, and where can you obtain them?

Three distinct kinds of information are required:

| Source              | What it preserves                                 |
| ------------------- | ------------------------------------------------- |
| Application package | How the application operates.                     |
| Installation record | How we have chosen to instantiate and compose it. |
| Backup              | The work performed using it.                      |

## What constitutes an installation?

An installation brings together the application instances, connections and infrastructure we operate and hand over as a unit.

Consider the [ACME reference installation](https://github.com/bartlapp/bartl-app/blob/main/records/reference-installation/README.md#composed-services). Paperless and Forgejo use Keycloak for login. All three applications back up to separate repositories on the same Restic endpoint.

Restic runs on cluster A. The other three services run on B. Cluster C stands empty, ready for reconstruction. **Four services, three clusters, one installation.**

Normally one customer's environment forms one installation. Adding a cluster or replacing a server does not create another one. If administrative access must be separate, use separate installations and restrict the credentials accordingly. Different names or secret stores alone cannot enforce that separation.

## What must we remember?

> Retain a value only when a later supported operation needs it and cannot derive it from other retained inputs and the selected package version.

Record which services to run, where to run them, which releases and settings to use and how to connect them. Distinguish our choices from the identifiers and addresses a provider assigns. Keep references to the credentials, keys and recovery points each procedure requires.

For example, if the package derives a service hostname from the instance name and the installation's domain, those inputs suffice. Record the hostname itself only if we override it.

Keep each fact where it belongs:

| Information                                                   | Where to find it                                       |
| ------------------------------------------------------------- | ------------------------------------------------------ |
| Technical choices, dependencies and required provider results | Installation record                                    |
| Passwords, private keys and tokens                            | Protected storage identified by the record             |
| Current health, access and authority to accept writes         | Live checks against the application and infrastructure |
| Responsibilities, approvals and agreed limits                 | Operating agreement or decision                        |
| Test results, timings and limitations                         | Release, integration or service assessment             |

The [installation record](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-reference.md) is the single source for installation-specific settings. If a necessary input exists only in someone's notes or on the original installer's workstation, correct the record or the package interface.

## What can we afford to forget?

We can regenerate derived files and look up defaults in the selected package. If we copy a default hostname into the record, it becomes an override. Change the domain later and the old hostname stays put.

An intermediate result can still be essential. If a provider creates a server and the next step fails, we need the server's identifier to resume safely or remove it. Only discard a value when nothing depends on it.

Yesterday's status cannot tell us whether the server is running today. Check the system itself. An unreachable server is not proof that it is gone.

## What changes and what stays the same?

An **instance** is the particular service we operate. A **deployment** specifies where and with which release we run that instance.

When ACME reconstructs Paperless on C, the deployment changes. It's still the same document service, with the same identity and relationships to Keycloak and Restic. Giving another department its own independent document service would create a second instance, even on the same cluster with the same package.

The old and new deployments can both appear in the record during replacement. That does not authorize both to accept production writes. The operator must [verify which deployment can serve production](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#service-authority-and-promotion).

Configuration and runtime decisions have different lifetimes. Updating a setting must not restart an intentionally stopped application or reset its replica count. The operator chooses those settings explicitly for a replacement.

## How do applications work together?

Paperless needs to know where users sign in and which client identity to use. It does not need to know how Keycloak runs its database. Keycloak needs Paperless's callback address, not the rules Paperless uses to construct it.

Each package declares what it offers and what it needs. The record identifies which services to connect. Each package derives its own settings from that choice.

A compatible external service can supply the same interface. Using it gives us no authority to administer or delete it. Even for resources we manage, removal requires authorization and a check for other users and data that must survive.

## What must remain independently available?

A reference to a backup is useless if the only key that unlocks it was on the server we lost. At ACME, we must be able to retrieve Keycloak's backup from Restic before Keycloak is available to sign us in.

The installation record, exact release artifacts, configuration, backups, credentials, keys and recovery procedures must survive the loss we plan for. An authorized successor must be able to obtain and use them without the original workstation or cluster. They also need access to suitable infrastructure and any external services the applications depend on.

## How do we know the description is sufficient?

**Can another administrator reconstruct the installation without access to the original environment or its original installer?**

Give them the record, the public procedures and authorized access to the required inputs. Can they identify the right releases and recovery points, restore the services in dependency order and reconnect them? Can users sign in, open a document they saved before the loss and save a new one with the right permissions?

A valid record can still point to a missing backup. Only [performing the recovery](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md#service-recovery-and-activation) shows whether the installation can be restored within the agreed interruption and data-loss limits.

> **The application contract eliminates the repeated engineering of application-specific operating procedures.**
>
> **The installation contract eliminates the repeated discovery of installation-specific knowledge.**
