<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# What defines an installation?

Imagine your entire production environment is gone.

You have the application packages. You have the backups. You have suitable infrastructure.

**Would you know what to rebuild?**

Which applications? Which versions? With which configuration? How were they connected? Where are their backups? Which credentials and keys do you need, and where can you obtain them?

Now imagine your production environment is still running.

**Could you build another working copy without disturbing the original?**

## What constitutes an installation?

ACME's staff file and retrieve documents in Paperless. They sign in through Keycloak. Both applications back up to separate repositories on a Restic server.

ACME's document archive is an **instance** of Paperless. A **deployment** specifies where and with which release we run that instance. Giving another department its own independent archive would create a second instance, even on the same server.

An **installation** brings together the instances, connections and infrastructure we operate and hand over as a unit. The [installation record](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-reference.md) tells us which services to deploy, where to run them and how to connect them. The backups preserve the users' work.

Normally one customer's environment forms one installation. Adding or replacing a server doesn't create another one. If administrative access must be separate, use separate installations and restrict the credentials accordingly. Different names or secret stores alone cannot enforce that separation.

## How do applications work together?

ACME adds Forgejo for private Git hosting. Developers want to sign in with their existing accounts. Forgejo gets its own backup repository alongside those for Paperless and Keycloak. [Four services, one installation](https://github.com/bartlapp/bartl-app/blob/main/docs/example-installation.md).

For employee sign-in, ACME's Forgejo instance depends on its Keycloak instance. Define that **dependency** once. A **binding** answers a more specific question: which Keycloak deployment does this Forgejo deployment use?

Each package declares what it offers and what it needs. It derives its own settings from the binding. Keycloak needs Forgejo's callback address. It doesn't need to know how Forgejo constructs it.

Adding Forgejo must not change where Paperless sends users to sign in.

A compatible external service can supply a dependency. Using it gives us no authority to administer or delete it.

## What changes and what stays the same?

### Can we recover just one document?

Someone deleted an invoice this morning. Can ACME get it back without losing the documents filed since then?

An administrator selects yesterday's recovery point and reconstructs Paperless on independent storage. It's the same instance, now with two deployments. Both can run. Only one may do production work.

The original is **live**. The copy is [**isolated**](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#isolation). The administrator can export the invoice and dispose of the copy while employees continue filing documents.

The copy needs to read a production backup to recover the invoice. It doesn't need to publish a single backup of its own.

### Can we upgrade Forgejo on its own?

ACME prepares a second deployment of Forgejo with a newer release. It will use the same Keycloak and Restic services. Neither needs replacing.

The replacement stays isolated during testing. Knowing how to reach Keycloak and Restic doesn't authorize it to accept production work or publish competing backups.

What about commits pushed since the test began? Reconstruct from the verified final recovery point or use a supported procedure to bring the target up to date. Before [activating the replacement](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#service-authority-and-promotion), the operator must establish that the old deployment cannot continue or resume production work.

**Only the operator can grant production authority.** Starting or stopping a deployment doesn't change it. Restoring the application's identity from a backup must never restore its permission to participate in production.

Before retiring the old deployment, check what still depends on it. Removal requires authorization. Preserve the instance, its backup history and any resources or credentials still in use.

## Which deployments belong together?

Now ACME wants to rehearse recovery of the entire installation. When employees sign in to the copy of Paperless, **which Keycloak should they reach?**

A **scope** groups deployments for resolving dependencies. Each deployment belongs to one scope. If we don't specify one, it belongs to the installation's default scope.

Both Forgejo deployments could share the default scope. For the rehearsal, ACME puts a copy of each service in a second scope. The dependencies stay the same. The bindings change.

| Scope     | Sign-in for Paperless and Forgejo | Backup destination for each application           |
| --------- | --------------------------------- | ------------------------------------------------- |
| Default   | Original Keycloak                 | Its own repository on the original Restic server  |
| Rehearsal | Recovered Keycloak                | Its own repository on the rehearsal Restic server |

Separate backups needn't represent the same instant. What if the recovered archive grants access to a user who doesn't yet exist in the recovered Keycloak? Check sign-in and permissions across the recovered services.

**Scope determines where to look. Isolation determines what the deployment may affect.** A scope name alone enforces no restrictions and grants no permissions.

Preserve existing bindings unless the operator explicitly changes them. If a provider disappears, report the missing dependency. Don't silently redirect its consumers.

For a new binding, the operator can select a provider explicitly. Otherwise, look for a suitable deployment of the required instance in the same scope:

- If there's exactly one, use it.
- If there are several, require an explicit choice. Don't guess from age, readiness or running state.
- If there's none, supply a provider or use a supported configuration that doesn't need it. Never silently fall back to another scope.

A scope can contain just one service. If the invoice investigation needs Keycloak, supply it. If the package supports local administration without Keycloak, that may be enough.

To cross scopes, name the provider and authorize the specific use. Every binding must respect isolation.

**The recovery source and the backup destination can differ.** ACME authorizes the rehearsal to read production backups for reconstruction. The rehearsal publishes new backups only to its own repositories.

Before applying a change, the operator must be able to inspect the effective connections and restrictions. Activation alone doesn't change scope membership, bindings or traffic routes.

## What must we remember?

> Retain a value only when a later supported operation needs it and cannot derive it from other retained inputs and the selected package version.

Record the selected releases, placement, settings and dependencies. Include scope assignments and bindings we can't derive. Distinguish our choices from the identifiers and addresses a provider assigns. Keep references to the credentials, keys and recovery points each procedure requires.

With just one Keycloak deployment in the default scope, the binding for Paperless is unambiguous. Before adding a second candidate, record which one Paperless uses unless a stable service address already preserves that choice.

Keep each fact where it belongs:

| Information                                                                     | Where to find it                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Technical choices, dependencies and required provider results                   | Installation record                                    |
| Desired running state, replica count and production authority                   | The deployment's runtime controls                      |
| Passwords, private keys and tokens                                              | Protected storage identified by the record             |
| What actually runs, who has access and which deployment can write to production | Live checks against the application and infrastructure |
| Responsibilities, approvals and agreed limits                                   | Operating agreement or decision                        |
| Test results, timings and limitations                                           | Release, integration or service assessment             |

The installation record is the single source for installation-specific configuration. If a necessary input exists only in someone's notes or on the original installer's workstation, correct the record or the package interface.

Choose the running state, replica count and authority explicitly for a replacement. Updating configuration must not restart an intentionally stopped deployment, reset its replica count or lift isolation.

## What can we afford to forget?

We can regenerate derived files and look up defaults in the selected package. If the package derives a hostname from the instance name and domain, record the hostname only to override it.

Keep the selected point's identifier so you can resume an interrupted reconstruction. Once recovery is complete, retain the reference only if a later operation or verification needs it. The choice we made to retrieve the invoice must not govern tomorrow's recovery.

An intermediate result can still be essential. If a provider creates a server and the next step fails, we need the server's identifier to resume safely or remove it. Only discard a value when nothing depends on it.

Yesterday's status cannot tell us whether the server is running today. Check the system itself. An unreachable server is not proof that it is gone.

## What must remain independently available?

A reference to a backup is useless if the only key that unlocks it was on the server we lost. At ACME, we must be able to retrieve Keycloak's backup from Restic before Keycloak is available to sign us in.

The installation record, exact release artifacts, configuration, backups, credentials, keys and recovery procedures must survive the loss we plan for. An authorized successor must be able to obtain and use them without the original workstation or cluster. They also need access to suitable infrastructure and any external services the applications depend on.

## How do we know the description is sufficient?

**Can another administrator reconstruct the installation without access to the original environment or its original installer?**

Give them the record, the public procedures and authorized access to the required inputs. Can they identify the right releases and recovery points, restore the services in dependency order and reconnect them? Can users sign in, open a document they saved before the loss and save a new one with the right permissions?

Now repeat the exercise while the original installation stays in use. Can the administrator recover the new work from the copy's own backups and dispose of the copy without disturbing production?

A valid record can still point to a missing backup. Only [performing the recovery](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md#service-recovery-and-activation) shows whether the installation can be restored within the agreed interruption and data-loss limits.

> **The application package preserves the knowledge of how to operate the application.**
>
> **The installation record preserves the knowledge of how our applications work together.**
>
> **Neither should have to be engineered again when we rebuild.**
