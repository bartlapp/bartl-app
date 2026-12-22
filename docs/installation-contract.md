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

**An installation is what we operate and hand over as a unit. It need not include everything it depends on.**

In this example, Paperless, Keycloak and Restic are **managed** services: we operate all three for ACME. If ACME already runs Keycloak, it can **supply** employee sign-in without handing over responsibility for Keycloak.

If an existing service meets our requirements, we need to know how to consume it, not how to build it.

Normally one customer's environment forms one installation. Adding or replacing a server doesn't create another one. If administrative access must be separate, use separate installations and restrict the credentials accordingly. Different names or secret stores alone cannot enforce that separation.

## How do applications work together?

ACME adds Forgejo for private Git hosting. Developers want to sign in with their existing accounts. Forgejo gets its own backup repository alongside those for Paperless and Keycloak. [Four services, one installation](https://github.com/bartlapp/bartl-app/blob/main/docs/example-installation.md).

**An application declares what it needs. A provider declares what it offers. The installation determines which offer satisfies which requirement.**

Forgejo needs an identity provider that supports OpenID Connect (OIDC). ACME chooses the same identity service for Forgejo and Paperless. Define that **dependency** once per service. A **binding** answers a more specific question: which issuer and client registration does this deployment use?

Whether we manage Keycloak or ACME supplies a compatible provider, Forgejo declares its callback address and the provider supplies its issuer URL. Each package derives its own settings from the binding. Adding Forgejo must not change where Paperless sends users to sign in.

The same principle applies to infrastructure. Forgejo needs a valid TLS certificate for its hostname. Who operates the certificate issuer? Who renews the certificate?

| Responsibility        | Employee sign-in                                      | HTTPS                                        |
| --------------------- | ----------------------------------------------------- | -------------------------------------------- |
| Operate the service   | Run Keycloak.                                         | Run the certificate issuer.                  |
| Administer a resource | Register Forgejo's OIDC client and rotate its secret. | Request and renew Forgejo's certificate.     |
| Consume the resource  | Forgejo uses the client to sign employees in.         | The HTTPS endpoint presents the certificate. |

ACME can let us administer Forgejo's client without granting us control of Keycloak. It can also supply and renew the certificate itself. Consuming a resource gives us no authority to administer or delete it.

Verify both bindings through Forgejo. Can an employee reach the intended address over trusted HTTPS and sign in with the expected permissions?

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

A **scope** groups deployments and supplied offers for resolving dependencies. Each belongs to one scope. If we don't specify one, it belongs to the installation's default scope.

Both Forgejo deployments could share the default scope. For the rehearsal, ACME puts a copy of each service in a second scope. The dependencies stay the same. The bindings change.

| Scope     | Sign-in for Paperless and Forgejo | Backup destination for each application           |
| --------- | --------------------------------- | ------------------------------------------------- |
| Default   | Original Keycloak                 | Its own repository on the original Restic server  |
| Rehearsal | Recovered Keycloak                | Its own repository on the rehearsal Restic server |

Separate backups needn't represent the same instant. What if the recovered archive grants access to a user who doesn't yet exist in the recovered Keycloak? Check sign-in and permissions across the recovered services.

**Scope determines where to look. Isolation determines what the deployment may affect.** A scope name alone enforces no restrictions and grants no permissions.

Preserve existing bindings unless the operator explicitly changes them. If a provider disappears, report the missing dependency. Don't silently redirect its consumers.

For a new binding, the operator can select an offer explicitly. Otherwise, consider only compatible offers for the chosen service in the same scope, whether managed or supplied:

- If there's exactly one, use it. If several resources satisfy the requirement, ask which to use.
- If there are several, require an explicit choice. Don't guess from age, readiness or running state.
- If there's none, supply a provider or use a supported configuration that doesn't need it. Never silently fall back to another scope.

A scope can contain just one service. If the invoice investigation needs Keycloak, supply it. If the package supports local administration without Keycloak, that may be enough.

To cross scopes, name the provider and authorize the specific use. Every binding must respect isolation.

**The recovery source and the backup destination can differ.** Use the deployment's backup destination as the recovery source when it unambiguously identifies the required history. An explicit source takes precedence for that reconstruction only.

ACME authorizes the rehearsal to read production backups for its initial reconstruction. The rehearsal publishes new backups only to its own repositories. To recover work done during the rehearsal, use those repositories.

Before applying a change, the operator must be able to inspect the effective connections and restrictions. Activation alone doesn't change scope membership, bindings or traffic routes.

## What must we remember?

> Retain a value only when a later supported operation needs it and cannot derive it from other retained inputs and the selected package version.

The **specification** describes what we want. The [installation record](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-reference.md) contains the specification and everything else we must remember to operate what we have established.

Specify which services to operate, which capabilities others supply and how to connect them. Include releases, placement, scope assignments and bindings we can't derive. Keep references to the credentials, keys and recovery points each procedure requires.

Suppose the identity provider assigns Forgejo a client ID. Keep that ID and a reference to the client secret. There's no need to copy the callback address Forgejo derives from its configuration.

One Keycloak deployment can offer several issuers, each with several client registrations. Derive a binding only when both the offer and the required resources are unambiguous. Before adding another candidate, record any choice that would otherwise become ambiguous.

The live Paperless deployment takes its last backup at 09:00. The rehearsal copy takes its own at 09:15. Now both deployments are gone. **Which backup is Latest for production?**

The 09:00 backup. If the other retained inputs don't identify the production history, record which history to use and keep that reference current when production moves. Knowing where to recover production data never authorizes a deployment to go live.

Keep each fact where it belongs:

| Information                                                                     | Where to find it                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Technical choices, dependencies and overrides                                   | Specification in the installation record               |
| Assigned identifiers and addresses needed for later operations                  | Retained resource information in the same record       |
| Desired running state, replica count and production authority                   | The deployment's runtime controls                      |
| Passwords, private keys and tokens                                              | Protected storage identified by the record             |
| What actually runs, who has access and which deployment can write to production | Live checks against the application and infrastructure |
| Responsibilities, approvals and agreed limits                                   | Operating agreement or decision                        |
| Test results, timings and limitations                                           | Release, integration or service assessment             |

The installation record is the single source for installation-specific configuration. If a necessary input exists only in someone's notes or on the original installer's workstation, correct the record or the package interface.

Choose the running state, replica count and authority explicitly for a replacement. Updating configuration must not restart an intentionally stopped deployment, reset its replica count or lift isolation.

## What can we afford to forget?

We can regenerate derived files and look up defaults in the selected package. If the package derives a hostname from the instance name and domain, record the hostname only to override it.

To resume an interrupted reconstruction, keep the point's identifier and any source reference you can't derive. After recovery, retain them only if a later operation or verification needs them. The choice we made to retrieve the invoice must not govern tomorrow's recovery.

An intermediate result can still be essential. If a provider creates a server and the next step fails, we need the server's identifier to resume safely or remove it. Only discard a value when nothing depends on it.

Yesterday's status cannot tell us whether the server is running today. Check the system itself. An unreachable server is not proof that it is gone.

## What must remain independently available?

A reference to a backup is useless if the only key that unlocks it was on the server we lost. At ACME, we must be able to retrieve Keycloak's backup from Restic before Keycloak is available to sign us in.

The installation record, exact release artifacts, configuration, backups, credentials, keys, recovery procedures and relevant operating decisions must survive the loss we plan for. An authorized successor must be able to obtain and use them without the original workstation or cluster. They also need access to suitable infrastructure and any external services the applications depend on.

## How do we know the description is sufficient?

**Can another administrator reconstruct the installation without access to the original environment or its original installer?**

Give them the record, the public procedures, the relevant operating agreement or decisions and authorized access to the required inputs. Can they tell which services to rebuild and which to reconnect to? Can they identify the right releases and recovery points and restore the services in dependency order?

Can they establish who operates each dependency, who administers the resources they consume and how to request a change? For example, who renews Forgejo's certificate before it expires?

Can users sign in, open a document they saved before the loss and save a new one with the right permissions?

Now repeat the exercise while the original installation stays in use. Can the administrator recover the new work from the copy's own backups and dispose of the copy without disturbing production?

A valid record can still point to a missing backup. Only [performing the recovery](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md#service-recovery-and-activation) shows whether the installation can be restored within the agreed interruption and data-loss limits.

> **The application package preserves the knowledge of how to operate the application.**
>
> **The installation record preserves the knowledge of how our applications work together.**
>
> **Neither should have to be engineered again when we rebuild.**
