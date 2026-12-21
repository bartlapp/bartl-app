<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Operating software is part of delivering software.

Software provides business value only when it is put into production.

**And kept there.**

That is operations.

## But keeping it there means changing it.

Software evolves. Dependencies change. Security vulnerabilities are discovered. Infrastructure reaches the end of its useful life. Business requirements change.

Leaving a running system untouched is not a sustainable operating strategy.

We therefore want every change to production to be as safe, reliable, predictable and economical as possible.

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

Suppose we restore a document service. We can find an invoice in the search results, but we can't open it. Someone uploaded it after the file backup finished and before the database backup began. Both backups succeeded.

Automating those two jobs would let us make the same mistake every night.

Instead, we can fix the procedure and write a test that uploads an invoice while a backup is running. Restore that backup. If the invoice appears in the search results, can we open the original?

With the operating procedure in code, we can review the fix, version it with the application and run the test against each release. Every installation using that release benefits from the same correction.

## Where does that knowledge belong?

The storage system can preserve every byte we give it. It can't tell us which files and database entries belong together.

That knowledge belongs with the application. A Bartl package uses the application's own tools to capture a consistent backup. If writes have to pause, the package coordinates the pause. If the application can take a consistent backup while people work, let them work.

People decide how much interruption and data loss they can accept, when to upgrade and when to switch production over. The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#responsibility-boundaries) explains which steps the package must carry out for them.

## When are we done?

A planned upgrade can succeed even if the only copy of the backup's decryption key lives on the original machine. Now take that machine away.

Can another administrator get the service back using the public instructions and what we kept independently of that machine? If they need a private script or a call to the original installer, part of the delivery is missing.

Measure how long it takes before people can work again and how much work they lost. Check who was affected. Did we stay within the limits we agreed to?

The [ACME reference installation](https://github.com/bartlapp/bartl-app/blob/main/records/reference-installation/README.md#selected-test-objectives) takes the test one step further. After recovery, users must be able to open yesterday's documents and save today's.

**And today's work has to come back from the next backup.**
