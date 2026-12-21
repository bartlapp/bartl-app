<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Bartl: deliver operating knowledge

Imagine taking over a document service. The database backup succeeded. So did the file backup. Can you promise a user that every document they find in a search will open?

Suppose someone uploaded a document between the two backups. The database lists it but the file is missing. Both backups can pass their integrity checks, yet together they can't restore a usable service.

## What Bartl does

An administrator has to know which processes can keep running and which can interfere with the backup. Even with that knowledge, someone still has to automate the steps, test the restore and maintain the procedure as the application changes.

A Bartl package uses the application's own export procedure to capture data that belongs together. If the application needs a pause, the package coordinates it. If the application can produce a consistent export while people work, there's no reason to stop them. The administrator gets one recovery point instead of a collection of exports to match by hand.

Expertise is still valuable. Bartl makes its results reusable.

## One migration path

Now install a newer release on an empty machine. The package restores the documents and database before the application starts. From there, the application runs the same migrations it would run if the data were already on disk.

That upgrade exercises recovery as well. It doesn't prove that you could survive losing the original machine if, for example, the only copy of the decryption key still lives there.

## What the operator can expect

You choose the destination, release and timing, and decide how much interruption or data loss you can accept. The package asks only for inputs it can't derive and reuses recorded choices when you resume.

Now give another administrator the release, configuration, infrastructure access, backup and keys. Can they recover the service using the public instructions alone? If they need a private script or a call to the original installer, part of the solution is missing.

The final check is the user's task. Find a document, open the original, save another and retrieve it. A running process can't tell you whether that worked.

## Where everything lives

The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) defines the standard. Each package explains how to operate it and records what its releases actually passed. The [ACME reference installation](https://github.com/bartlapp/bartl-app/blob/main/records/reference-installation/README.md) shows how several packages work together.
