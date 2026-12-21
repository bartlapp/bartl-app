<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Bartl: deliver operating knowledge

## What Bartl does

Bartl makes a competent operator's application-specific work executable. Start with supported upstream procedures for startup, stop, backup, restore and upgrades. Use what the application already provides and add only missing automation or necessary coordination. Bartl names this operating capability delivered with the service, not an overarching toolchain for managing customer installations.

An operator knows, for example, which data belongs together, which components must run during capture and when an application is usable after migration. That knowledge should not have to be assembled afresh from instructions and experience on every execution. It belongs in the application or its maintained operating package. **Executable operating knowledge becomes part of the delivered solution.**

Bartl does not invent a parallel lifecycle. Native initialization, process control, backup and migration remain responsible for the work they already perform. Each custom mechanism must automate a necessary operator action or close a concrete gap in the supported procedure. The shared implementation can be versioned, checked and improved; a correction benefits every subsequent execution.

## What the operator can expect

People choose the destination, software version, timing and accepted risk. The solution executes its application-internal steps, checks the result and reports failures rather than returning missing technical work to the human. Providing the declared environment and coordinating applications remain the operator's responsibility, through documented interfaces.

A competent administrator must be able to use the package independently, without private company tools, undocumented intervention or knowledge of its implementation. They need a complete operating path with obtainable release artifacts, clear prerequisites and useful result checks. Genuine inputs are selected once, derivable values are computed and retained choices are reused when resuming. Ordinary operation stays separate from preparation and repair; linked procedures must fit together without missing steps.

**Working behavior alone is insufficient.** Every imposed operating step and prerequisite must also be necessary for the supported task. An additional control layer does not complete an awkward operating path. Qualification exercises the delivered path with the intended artifacts and interfaces, through to useful application behavior. This is the delivery standard, not a blanket statement about the current state of every package.

## What Bartl encompasses

**The package.** A bartlized application keeps its native lifecycle — the upstream chart, its jobs, the application's own backup and migration — and adds only the coordination upstream does not provide. The package README owns the executable procedures for installation, stop, capture, reconstruction, replacement and removal. Its `records/` own what qualification actually proved.

**The installation record.** One versioned `installation.yaml` per installation selects identity, clusters, deployments, services, protected inputs and recovery points, validated offline against a schema. It contains no secret values; protected inputs stay in operator custody.

**The startup decision.** Installed or started, the application works out what needs doing: existing data is used as-is; otherwise the latest backup is restored; with no store or no backup yet, it starts from initial data; newer software performs the necessary supported update. A failed observation blocks startup — it never authorizes initialization.

**Capture and recovery points.** Routine capture is scheduled and unattended, producing points consistent by the application's upstream model; any quiescence that model requires is declared in the package's capture profile, temporary and within declared operating limits, with runtime resumption afterwards governed by current run intent and access restoration separately by access authority, never undoing an operator stop. Final capture for a planned replacement stops writers first and holds exclusive write authority. Points are portable artifacts in an operator-owned store, never package-internal state. Passing integrity checks alone does not make a point application-consistent.

**Replacement, not in-place mutation.** A new release or target is brought in by source-independent reconstruction on a fresh installation — the same procedure as disaster recovery — followed by explicit production activation and source retirement under a retention decision. The application's own native startup and data upgrade perform the migration; there is no second upgrade mechanism.

**Evidence over assertion.** Guidance states what to obey; records state what was proven, with exact artifacts, observed outcomes and limits. Qualification exercises the delivered path with the released artifacts through to useful application behavior.

## Where everything lives

- Spec: the [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) (required behavior, qualification, service recovery and activation) and the [installation contract](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md) (record semantics, identity, ownership, protected inputs).
- Procedure: the [operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md) for workstation and daily operation; each package's README for its services.
- Evidence: each repository's `records/`; the [ACME reference installation](https://github.com/bartlapp/bartl-app/blob/main/records/reference-installation/README.md) is one composition's integration record.
