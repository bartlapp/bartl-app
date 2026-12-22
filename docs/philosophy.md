<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Operating software is part of delivering software.

Software provides business value only when it is put into production.

**And kept there.**

That is operations.

## But keeping it there means changing it.

Software evolves. Dependencies change. Security vulnerabilities are discovered. Infrastructure reaches the end of its useful life. Business requirements change.

Leaving a running system untouched is not a sustainable operating strategy.

We therefore want our systems to be secure, reliable, performant, resilient, economical and sustainable.

And we want every change to production to meet the same high standards.

[What do we mean by operational excellence?](#what-do-we-mean-by-operational-excellence)

## And things will go wrong.

Despite our best efforts.

When they do, three questions matter:

- How quickly can we resume our work?
- How much work have we lost?
- How many people are affected?

The answers to these questions should influence the design of the system long before the first incident occurs.

## What if we started with recovery?

Imagine the original installation is gone.

What would it take to get the application back into production?

- The software.
- Its configuration.
- Its saved data.
- Suitable infrastructure.
- The knowledge of how to turn all of the above into a working application.

**What if we made that knowledge executable?**

## What else have we just solved?

If we can reconstruct an application from scratch, we can certainly install it for the first time.

If we reconstruct it using a newer release and perform the necessary migrations, we can upgrade it.

If we reconstruct it on a different server, we can move it.

Different reasons for doing essentially the same work.

## Why reserve recovery for emergencies?

We have to upgrade our applications anyway.

Why not use that opportunity to exercise the very procedures we depend on when things go wrong?

Restore a backup on a fresh machine and start the new release. The application runs the same migrations it would run on existing data. Before switching over, we can see what came back, how long it took and whether the application works.

> We want to eliminate the repeated engineering of operating procedures while encouraging their repeated execution.
>
> The former is waste. The latter is how we establish and maintain confidence in our ability to operate the software.

## Apply software engineering to operations.

We want changes to production to be testable, reproducible, reviewable, auditable and observable.

If we want our operations to exhibit the qualities of well-engineered software, why don't we apply the methods of software engineering to operations?

Suppose we restore a document service. We can find an invoice in the search results, but we can't open it. Someone uploaded it after the file backup finished and before the database backup began. Both backups succeeded.

Automating those two jobs would let us make the same mistake every night.

Instead, we can fix the procedure and write a test that uploads an invoice while a backup is running. Restore that backup. If the invoice appears in the search results, can we open the original?

With the operating procedure in code, we can review the fix, version it with the application and run the test against each release. Every installation using that release benefits from the same correction.

That's the point of **Operations as Code**.

## Where does that knowledge belong?

The storage system can preserve every byte we give it. It can't tell us which files and database entries belong together.

That knowledge belongs with the application. A Bartl package uses the application's own tools to capture a consistent backup. If writes have to pause, the package coordinates the pause. If the application can take a consistent backup while people work, let them work.

People decide how much interruption and data loss they can accept, when to upgrade and when to switch production over. The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#responsibility-boundaries) explains which steps the package must carry out for them.

## Why doesn't software have an operating interface?

Who needs that invoice, and how do they get it?

| Interface             | Who uses it?          | What do they want to do?                              |
| --------------------- | --------------------- | ----------------------------------------------------- |
| User interface        | An employee           | Find the invoice and open the original.               |
| Programming interface | The accounting system | Retrieve the invoice by its identifier.               |
| Operating interface   | An administrator      | Recover yesterday's copy without losing today's work. |

We routinely design the first two interfaces. For the third, we often rely on an administrator who knows which scripts to run and in what order. Why not design, test, version and maintain the **operating interface** just as deliberately?

Consider what a Kubernetes administrator already knows about an unfamiliar workload. They can inspect its Pods, read logs and watch a rollout. Now ask them which data to restore together. How far does their Kubernetes knowledge take them?

Suppose they've recovered a deleted invoice from Paperless. Now someone needs a deleted Git repository back from Forgejo. The administrator should recognize the procedure: choose a recovery point, start an isolated copy and check which point came back. Paperless must keep documents consistent with database entries. Forgejo must do the same for Git repositories, issues and large files.

**The operating model carries over from one application to the next. The expertise to carry it out comes with each application.**

## What if we applied the same reasoning to an entire installation?

We started by asking what it would take to reconstruct an application.

**What would it take to reconstruct an entire organization's digital working environment?**

At ACME, employees sign in to Paperless and Forgejo through Keycloak. Imagine all three applications have recovered successfully. The documents are there. So are the Git repositories. But the Keycloak backup predates the registration of Forgejo. Developers can't sign in to Forgejo with their company accounts.

Recovering each application is necessary. Recovering the relationships between them is just as important.

The packages know how to reconstruct the applications. The [installation record](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md#what-must-we-remember) tells us which releases to use, how the applications fit together and which external services to reconnect. The backups preserve people's work. We must be able to retrieve all three, along with the necessary credentials and keys, without the original environment.

## The recovery principle composes

| Reconstruct…           | One application          | An installation                                        |
| ---------------------- | ------------------------ | ------------------------------------------------------ |
| From scratch           | Install it               | Set up a new working environment                       |
| From saved state       | Recover it               | Resume work across services                            |
| Elsewhere              | Move it                  | Replace the infrastructure                             |
| Alongside the original | Inspect an isolated copy | Rehearse recovery while people keep working            |
| With newer releases    | Upgrade it               | Test whether the upgraded services still work together |

An installation can form an organization's entire digital backbone or just the part we operate and hand over as a unit. If another team supplies employee sign-in, we depend on that team to make it available. Knowing how to reconnect to a service doesn't give us the ability to rebuild it.

> **The ability to reconstruct an application should not depend on the continued existence of its deployment.**
>
> **The ability to reconstruct an organization's digital working environment should not depend on the continued existence of its installation.**

## When are we done?

A planned upgrade can succeed even if the only copy of the backup's decryption key lives on the original machine. Now take that machine away.

Can another administrator get the service back using the public instructions and what we kept independently of that machine? If they need a private script or a call to the original installer, part of the delivery is missing.

Measure how long it takes before people can work again and how much work they lost. Check who was affected. Did we stay within the limits we agreed to?

The [ACME example](https://github.com/bartlapp/bartl-app/blob/main/docs/example-installation.md#would-tomorrows-recovery-work) takes the test one step further. After recovery, users must be able to open yesterday's documents and save today's.

**And today's work has to come back from the next backup.**

## What do we mean by operational excellence?

A perfectly reliable application can have a dreadful upgrade procedure.

### Properties of the running system

| Property    | What we mean                                                                       |
| ----------- | ---------------------------------------------------------------------------------- |
| Secure      | Data and functionality are protected against unauthorized access and modification. |
| Reliable    | The system consistently delivers its intended functionality.                       |
| Performant  | It meets the required performance under the expected workload.                     |
| Resilient   | It withstands or recovers from failures within agreed limits.                      |
| Economical  | Its value justifies the cost of operating and maintaining it.                      |
| Sustainable | It makes responsible use of resources throughout its lifetime.                     |

### Properties of changes to production

| Property     | What we mean                                                               |
| ------------ | -------------------------------------------------------------------------- |
| Predictable  | We understand the expected outcome and impact beforehand.                  |
| Testable     | We can establish whether a change works before exposing users to it.       |
| Reproducible | The outcome does not depend on who performs the change.                    |
| Reviewable   | Another person can examine and challenge the proposed change.              |
| Auditable    | We can establish what changed, when, why, by whom and with what result.    |
| Observable   | We can determine what is happening during and after execution.             |
| Verifiable   | We can demonstrate that the intended outcome was achieved.                 |
| Low-risk     | We limit the probability and consequences of failure.                      |
| Recoverable  | We have an exercised way to restore useful service if the change fails.    |
| Efficient    | Execution consumes no more time, resources or human effort than necessary. |

### Why recoverable rather than reversible?

Suppose an upgrade changes the database schema. Customers place orders before we discover a defect. Restoring the pre-upgrade backup would lose those orders. Fixing the new version may be safer than reverting to the old one.

**Rolling back the software must not inadvertently roll back the customer's work.**
