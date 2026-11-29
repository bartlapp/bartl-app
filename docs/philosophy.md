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

## The same machinery for existing and restored data

At startup, the application uses its existing data. If it is absent, Bartl restores an available backup. When both data and backup are confirmed absent, the application initializes its initial state. A failed access attempt is not evidence of absence.

**Existing and restored data pass through the same native startup, including supported migrations for the selected software version.** The difference is whether Bartl restored the data first. The operator selects the destination version, not the necessary internal migration steps. Restore does not call for a second upgrade mechanism.

A replacement upgrade can therefore also use the recovery path. Bartl restores the captured data on an independent target; the selected application version starts and upgrades it through its native procedure. The operator coordinates final state capture, verification and production handover. Application data is migrated; old deployment or controller resources need not be carried into the new installation.

This operating capability also enables reconstruction at another suitable location. The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#responsibility-boundaries) defines the responsibility boundaries, technical duties and evidence; the [implementation guide](https://github.com/bartlapp/bartl-app/blob/main/docs/how-to-bartlize.md) covers implementation and operating procedures.
