<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# How to Bartlize an application

> Bartlizing an application means discovering what a competent operator knows, identifying what the application already does, and making the difference executable.

You've installed Keycloak, backed up its database and restored it on another cluster. Users can sign in again.

**Have you Bartlized Keycloak?**

So far, you've demonstrated that _you_ can recover it. What would have happened if you hadn't been there to run `pg_restore` before Keycloak started?

## Plan the package

### 1. Understand what you are undertaking

You're building a reusable package. Deploying it for a customer or migrating a particular installation is a separate task.

Start with the [application contract](application-contract.md). It defines what to deliver and how to demonstrate it. Other packages and integration tests show how someone solved a particular problem. They don't set requirements for yours.

Choose one task a user must still be able to perform after recovery. For Keycloak, can the same user sign in to the same client with the same credentials and roles? Build and test that path before extending the scope.

### 2. Choose one supported configuration

Name an exact upstream release in the plan, not a version range or `latest`. Propose the source data and backup versions it will accept, its dependencies, the target requirements and the failures it will handle. Explain product limits and justify any additional package restrictions. Leave out optional integrations unless the task needs them.

**What do you need to ask the operator?** Only what you cannot establish yourself and what would change the plan. How much interruption and data loss can they accept? Must they recover data from a particular older release?

Choosing native tools, finding image digests and testing behavior are engineering work. The customer's repository address and backup schedule are installation settings. Neither belongs on a list of open design decisions.

Target Kubernetes unless the supported configuration explicitly says otherwise. [Base](https://github.com/bartlapp/base-k3s) supplies the reference clusters, not a mandatory dependency. Preserve [independent operation](application-contract.md#independent-operation).

For each dependency, identify who operates it. In this example, the Keycloak package manages a dedicated PostgreSQL database. Stopping the application includes stopping PostgreSQL. With an externally managed database, the package would still have to preserve Keycloak's data but must never stop the database service.

### 3. Exercise the native procedures

Read the upstream documentation and source for the selected release. Try the upstream package, including its Helm chart if it has one, on a disposable target. Install, start, stop, back up, recover and upgrade it. Pay attention to what **you** have to do between commands.

- Where does the application keep its data and identity? What must survive together? What can it rebuild? Which configuration, keys and external services must you supply separately?
- Which processes can change state or affect other systems, including scheduled jobs? What must run, drain or stop? How does upstream keep a backup consistent?
- How do you know each operation succeeded? Interrupt it. What remains, and how can you tell whether it is safe to retry?

In our example, PostgreSQL holds the realms, users, credentials, client relationships and signing keys. There are no extensions with persistent files. `pg_dump` can capture the data while Keycloak runs. `pg_restore` can restore it. Keycloak's own `kc.sh start` can initialize an empty database or migrate an existing one.

**How does the application interact with the outside world?**

| Interaction | What to investigate                                                    |
| ----------- | ---------------------------------------------------------------------- |
| Access      | Who can reach the application, through which interfaces and protocols? |
| Intake      | Where does it obtain work, including work nobody explicitly submits?   |
| Effects     | What can it change outside itself, directly or indirectly?             |
| Publication | Where does it publish results, events and backups?                     |

Investigate these during initialization, startup, normal operation, recovery, migration and shutdown.

### 4. Identify every gap against the application contract

Before deciding what to build, ask these questions for **every applicable requirement**, including [what happens when things go wrong](application-contract.md#what-happens-when-things-go-wrong):

1. What does upstream already provide?
2. What does the platform provide?
3. What must an administrator still know or do?
4. Which of those responsibilities [belong to the application](application-contract.md#responsibility-boundaries)?
5. How will you demonstrate that the delivered package meets the requirement?

Here are three examples from Keycloak:

| What you did by hand                          | What the package must do                                                                             | How to tell                                                                                                             |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Restored PostgreSQL before starting Keycloak. | Make the [startup decision](application-contract.md#startup-decision) before initialization.         | Start on empty storage with a backup. The original user can sign in without a separate restore command.                 |
| Ran `pg_dump` and sent the result to Restic.  | Produce [verified backups](application-contract.md#backup) on schedule without an operator.          | Wait for the schedule to fire and recover from the resulting point.                                                     |
| Scaled Keycloak to zero replicas.             | Distinguish scaling from [stopping the application](application-contract.md#stop-restart-and-scale). | At zero replicas the database remains available. A full stop also stops PostgreSQL and survives a configuration update. |

Now make the backup store unreachable. With intact local data, Keycloak must still start. With empty storage, the package must report the failed lookup and prevent initialization. Can your procedure tell the difference?

A routine backup and a final backup can use the same `pg_dump` command. The difference is what happens around it. For routine backups, pause only the work that consistency requires. For a planned replacement, stop writers first, keep PostgreSQL available for the final capture and keep writers stopped through shutdown.

An operator can accept losing the last hour's work. That tells you how old a recovery point may be. It doesn't make an inconsistent backup usable.

You've restored Keycloak on an independent cluster. Production DNS hasn't changed. Outbound network access is blocked.

**Is it isolated?**

Can it issue a token that a production application would accept?

Keycloak needn't contact that application. A user can present the token. Check which signing keys and credentials came back with the database. What if someone revoked a credential after the backup?

Look beyond startup, too. What work was pending when you took the backup? What might queue up during testing? What would happen to both if the operator [activated the copy](application-contract.md#service-authority-and-promotion)?

Now consider the [operating environment](application-contract.md#operating-environment):

> A customer offers you a suitable Kubernetes namespace, persistent storage, HTTPS routing, certificates, authentication and backup storage.
>
> They won't give you cluster administration, SSH access or infrastructure provider credentials.
>
> Can you operate your application?

For each obstacle, find out where it comes from:

| What you find                                                                                                                       | What to do about it                                         |
| ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| An application requirement: Keycloak's realm data must survive restarts.                                                            | Specify the storage behavior you need and how to verify it. |
| A limit of the supported configuration: restricted access uses Traefik Middleware.                                                  | Explain why this release needs it and how to check for it.  |
| An avoidable implementation dependency: your installer provisions an issuer even when the customer supplies a suitable certificate. | Let the application use the supplied certificate.           |
| An assumption in the instructions: the operator must create a namespace the customer has already provided.                          | Verify the supplied namespace instead.                      |

Turn the answers into a first package plan: the supported configuration, the native behavior you can reuse, the gaps to close and a test for each. Check the plan against the [conformance cases](application-contract.md#how-to-demonstrate-conformance). Where you don't know how upstream behaves, propose an experiment rather than a new mechanism.

## Operating standard

**The operator should execute operating procedures, not engineer them.**

Consider two administrators recovering the same application for different customers.

They may have different infrastructure, credentials, backup repositories and recovery objectives. They shouldn't have to independently discover which data belongs together, how to restore it, when to start which process or how to determine whether recovery succeeded.

That's the work you're doing here.

For every task you leave to the operator, ask:

> Would another organization operating the same application have to do essentially the same engineering work?

If so, do it once and deliver the result with the package.

### 5. Design the smallest sufficient solution

Use as little Bartl-specific machinery as the complete procedure requires. For every proposed or existing mechanism, ask first: does the supported use case require this outcome at all?

Use what upstream and the platform provide unless it falls short of or contradicts the contract. Can native configuration, a native command or a job that runs to completion close the gap?

For [recovery-point selection](application-contract.md#recovery-point-selection) and [isolation](application-contract.md#isolation), ask in this order:

1. **What can the native tools do?** Can the backup client restore a particular point by identifier? Which external interactions can the application disable or redirect?
2. **What can the platform enforce?** Can it provide independent storage, restrict access and prevent the copy from publishing into production backup history?
3. **What must the package still automate?** How will it verify that it restored the requested point? How will it keep restored settings and pending work from bypassing isolation?

The operator chooses isolation. They shouldn't have to work out which controls to apply or in what order. Establish isolation before any component can affect production.

A Kubernetes CronJob can schedule a PostgreSQL dump. That alone doesn't justify writing a controller. Coordinating startup, recovery, incoming stop requests and access as conditions change is a different problem. Introduce a controller only for ongoing coordination the application and platform cannot provide.

Justify the remaining mechanisms in the package design. Test uncertain native behavior before removing a safeguard. Account for declared failures even if they haven't happened. Existing code, passing tests, hypothetical users or a general appeal to safety don't justify extra restrictions, privileges, dependencies, operator duties or changes in failure policy.

Judge the whole procedure. Moving complexity into configuration, another component or the administrator's instructions doesn't remove it. Keep application-internal coordination in the package. The package checks that native startup has succeeded. The operator decides when to switch production traffic. Safe cutover alone does not require an irreversible withdrawal state, a distributed handover protocol or automatic reconciliation.

### 6. Build the package

Automate the missing steps, including their failure paths. Give each state change one owner. Use native transactions, locking, supervision and readiness where they suffice. Report observed results, not just requests. If a backup upload fails, for example, report failure and preserve the completed capture for another attempt.

Use one current [installation model](installation-contract.md) for new installations and replacements. Expose settings and connections through the [package interface](installation-reference.md#service-configuration-and-connections). Let the package translate those choices into native settings. For example, if the upstream image accepts the required settings as environment variables, there's no need to generate a second configuration file.

The Helm deployment model uses an application resource to hold the operator's run and replica settings. That tells you where to read those settings, not whether you need to write a controller.

Supporting legacy deployment layouts, controllers or state requires an explicit decision. Resuming a current installation and migrating supported application data do not require a legacy installation model.

Trace each [required privilege](application-contract.md#least-privilege) to an action. Who performs it: the operator, the application, a controller or a worker?

For example, a `KeycloakApplication` belongs to one namespace. Its custom resource definition (CRD) applies across the cluster. Show the platform administrator how to check the definition against the selected release and existing controllers, install it if absent and report the result. Can the operator then create the application in the supplied namespace without administering the cluster?

Organize the package README around operator tasks. Give starting conditions, shell, working directory, native commands in order and a useful result to check. Keep one procedure for each operation. At each handoff, say where to start, what to supply, what comes back and where to resume.

- Use upstream and package defaults unless operation or qualification requires a change. Explain each exception where you configure it.
- Prepare tools and identities once. Use native interfaces for daily work. Ask for each genuine choice once, derive the rest and reload recorded choices when resuming.
- Keep a sentence or command in a procedure only if it supplies an input, an action, a check or a condition that changes a decision.
- A shared script may automate repeated steps. Version and test it in its own repository. The documented native commands MUST remain sufficient to perform the task and check the result without the script.

Keep setup, migration, repair and qualification out of daily operation. Test accounts, synthetic fixtures and outage exercises are not startup prerequisites.

When this standard (the "Raised Bar") changes, review affected implementations, procedures and checks for consistency. Evidence applies only to the revisions, scope and standard assessed.

## Package delivery and qualification method

### Retain the candidate

Before starting a disposable builder, choose durable storage for images and chart archives. Keep the exact bytes, checksums and source identity in the draft release record. Verify independent retrieval. Keep drafts out of stable selection. Package instructions specify destinations, candidate tags and acquisition commands.

### 7. Operate it as a customer would

Start with the exact candidate and its public instructions. Follow every handoff literally, without private tools or the developer's checkout. For external backup, use an operator-supplied repository and independently held credentials and keys.

Have a platform administrator prepare the environment from your published requirements. Give the application operator separate credentials. Limit each person and workload to the permissions declared for the task at hand, from installation through removal.

Can the operator spot a missing prerequisite before installation without borrowing the administrator's credentials? If the procedure asks them to list every node, what fact do they need? Could the platform administrator supply that evidence instead?

For Keycloak, verify that the ingress preserves the client addresses used for restricted access. Can an administrator sign in from an allowed address? Is the same route closed to an ordinary client? An allowlist in the configuration alone proves neither.

Hand the application to another administrator. Can they check its health, operate it, recover it on fresh infrastructure and upgrade it without help from the installer?

When [backup is required](application-contract.md#backup), have them identify the production recovery source and verify its latest point themselves. Then give them this assignment:

> Recover an earlier state of the application while production continues running. Perform useful work on both the live and isolated deployments. Demonstrate that neither interferes with the other. Dispose of the recovered copy.

For Keycloak, choose a point before a user's roles changed. Can the administrator verify the earlier roles in the copy and the current roles in the live application? After disposal, can the user still sign in with the current roles?

**Don't just observe whether they succeed. Observe what they have to do to succeed.**

Did they have to:

- Read implementation source code to establish how an operation works?
- Discover undocumented prerequisites, dependencies or ordering constraints?
- Devise a procedure for coordinating application components?
- Write their own software to perform an operation or determine its outcome?
- Experiment to discover whether an interrupted operation can safely be resumed?

An administrator may choose to inspect the source or automate a documented procedure. They must not have to.

If a step is missing, contradictory or fails, stop. Fix the package or procedure, restore the starting conditions and repeat the affected path. Undocumented intervention cannot qualify a procedure. Changes to agreed behavior, scope, failure assumptions, authorization or limits require an explicit decision.

### 8. Demonstrate conformance

Run every applicable [conformance case](application-contract.md#how-to-demonstrate-conformance) through the public operator interface, including handover. Reuse checks where responsibilities match. No particular test runner is required.

Distinguish **not applicable**, **not implemented** and **not demonstrated**. A stateless application has nothing of its own to back up. A package that relies on someone to run every backup lacks scheduled capture. A package with a schedule nobody has seen fire still needs a test. Neither of the last two qualifies.

For Keycloak, compare the realm, client and user IDs before and after recovery. Sign in, verify the expected roles, create a group and find it in the next backup. A working login page alone wouldn't tell you whether you'd recovered the original realm.

Test the failures you claim to handle. Interrupt migration. Lose a command's reply. Corrupt the latest test backup while an older one remains usable. How do you know recovery stopped instead of silently restoring the older point?

If capture pauses work, exercise normal resumption, a concurrent stop and withdrawal of access alone. Check separately what runs and who can reach it.

Test the Bartl promise, not every upstream feature. Use synthetic data. Identify external effects and how to control them; don't assume that closing ingress stops background work. [Production activation](application-contract.md#service-authority-and-promotion) remains the operator's decision.

Keep package qualification separate from testing several applications together. A successful login through Keycloak says nothing about whether the client application backs itself up. A planned replacement doesn't prove recovery after unexpected loss of the source.

### 9. Deliver exactly what you tested

Publish to the authorized stable destination only after all applicable cases pass. Add results and limits to the same record and publish the release. Never rebuild between qualification and publication, overwrite a version or infer permission to change access or visibility.

### Keep the evidence with the release

**A completed exercise does not, by itself, justify creating a permanent document.**

Keep repeatable checks in source. Fix defects in the package or procedure and add regression tests. Track unresolved defects in the issue tracker. Keep raw output outside Git. Don't create session reports, execution diaries or evidence indexes.

Keep the exact artifacts, the revisions of the standard and procedures used, the cases exercised, the results and any consequential limits with the release. If a claim depends on several packages working together, identify the tested combination and any operator intervention. Link to the result rather than copying it into another repository. A successful integration test does not qualify the individual packages.

Preserve delivery candidates until qualification and verified durable publication. Then dispose of superseded binaries, downloads, lab credentials and raw output within the agreed cleanup scope.

Renew affected evidence after package changes. Editorial and routing changes require document verification, not an unrelated deployment exercise.

## When are we done?

> **An application is Bartlized when the delivered package demonstrably satisfies every applicable requirement of the application contract for its supported configuration.**
>
> Until then, it isn't.
