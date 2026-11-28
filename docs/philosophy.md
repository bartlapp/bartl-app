<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Bartl: deliver operating knowledge

Bartl makes a competent operator's application-specific work executable. Start with supported upstream procedures for ordinary lifecycle operations, backup, restore and upgrades. Use what the application already provides and add only missing automation or necessary coordination.

Operating capability becomes part of the delivered solution. People need to use the service securely, reliably and economically, even when its current arrangement fails, must no longer be used, or they choose to stop using it. The intended team must therefore be able to operate, change, recover and move the application within agreed limits.

## Deliver the operating knowledge with the application

Start with the application-specific work a competent administrator would do using the application's supported upstream procedures. Which data belongs together? How is it captured consistently, restored and brought to the selected software version? What must run or stop, and how do we know that the application is useful again? Infrastructure alone cannot answer these questions.

Bartl turns that work into a maintained operating package. It uses native initialization, backup, restore and migration rather than inventing a parallel lifecycle. Where something is missing, it adds the automation or coordination needed to complete the supported procedure. Each additional mechanism needs a concrete administrator action to automate or a demonstrated native gap to close. Machine interfaces let us develop, version, review and improve this operating work as software instead of repeating specialist assembly for every installation. **Executable operating knowledge becomes part of the delivered solution.**

The operator's experience is part of that result, not documentation added after implementation. The intended administrator must be able to use each package independently through its README and linked public procedures, with obtainable release artifacts, the declared environment and their own configuration, credentials and compatible external services. A company-specific onboarding process or management wrapper must not be needed to supply missing operating knowledge. This is a delivery standard, not a claim that every existing release already meets it.

People make the genuine choices: the required service, destination release, operating location, timing and accepted risk. The package performs its internal application work and checks the result. Instructions select real inputs once, derive what can be derived and read retained choices when work resumes. They separate normal operation from preparation, migration and repair. A handoff supplies the next entry point, inputs, expected result and continuation; it does not leave the administrator to assemble disconnected fragments or invent missing engineering.

This standard applies through linked prerequisites as well. Passing an unnecessary step to another package or a consultant does not make it necessary. A successful run shows that a path works, not that every imposed step belongs in it. Conversely, a deliberately broad qualification exercise is not excessive merely because it checks the complete promise. The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) defines the required behavior and evidence; the [implementation guide](https://github.com/bartlapp/bartl-app/blob/main/docs/how-to-bartlize.md) owns the development and operator-procedure method.

## Share the work that is actually the same

Installation, updating and recovery bring together much of the same application, configuration, data and connectivity. We change systems constantly, yet often reserve reconstruction for the emergency in which it is hardest to perform. Sharing the actual technical work makes corrections available to every use of it and reduces separate maintenance of installation, update and restore logic.

For application startup, existing data is used. If it is absent, an available backup is restored. When both data and backup are confirmed absent, native initialization supplies the initial state. Failed observation does not authorize initialization. **Existing and restored data pass through the same native startup and supported data migration for the chosen version.** The operator selects the destination release, not the application's internal migration steps.

The package owns knowledge of complete, consistent application state and its compatibility. Backup storage preserves and retrieves it; storage need not understand the application schema. Release artifacts, target configuration and independently usable keys complete the necessary inputs. The application contract defines the precise state, backup and failure-handling requirements.

## Use reconstruction for planned replacement

Why modify the current deployment when we can build and check its replacement first? A replacement restores application data into independent target state and lets the native procedure bring it to the selected version. This is supported reconstruction used for an update, not a second data-upgrade path. The target can have new deployment and management resources without migrating the old installation's controller resources. Application data still receives its necessary supported migration.

Using reconstruction for planned work gives the recovery path regular use instead of keeping it solely for emergencies. A preparation failure need not damage the source. The target can be on the same machine or cluster if capacity permits.

There is a price: extra capacity, copying and migration time, and coordination of production writes. A candidate prepared while the source changes needs a final consistent restore and renewed checks, or a supported catch-up path. The administrator coordinates the source, target and production activation through the documented service procedure. Preparing the target does not authorize it to take over. Once it accepts new production writes, the old copy is no longer a lossless fallback.

Replacement is worthwhile where these costs buy useful separation and recovery evidence. An in-place update can also be a valid native procedure, but it does not use restore. Required reconstruction capability does not require an additional migration of old deployment resources.

## Reconstruct elsewhere when the service requires it

Why must the replacement run at the current provider? If it can run elsewhere and users can actually continue their work there, reconstruction also gives us a usable exit. We can continue when the provider fails and reject its conditions when it still works. This improves our ability to act; it guarantees neither a lower price nor a better offer.

That consequence requires independent inputs and an executable path. Data, immutable releases, configuration, keys, procedures and credentials must remain available under the claimed failure conditions. The target needs the declared runtime, storage, connectivity and dependencies, with usable access, authority and capacity. Provider-specific provisioning supplies that environment without changing the application's reconstruction procedure. Approval and procurement belong to readiness; whatever cannot be obtained within the allowed interruption must be prepared beforehand.

The execution path and required services must remain usable under these conditions too. A central management service must not become a new irreplaceable prerequisite. The promised service and the failures it must withstand determine the required redundancy.

## Own and demonstrate the complete result

**Someone must remain responsible for the complete service.** Application, infrastructure, user access and external dependencies divide the work, not the outcome. The organization sets the required functionality and limits for protection, interruption, data loss and cost, and supplies the authority and resources to meet them. We need not operate everything ourselves, but must be able to judge and replace what we buy.

A service containing several applications does not make them one update or recovery unit. Actual state dependencies determine what must recover together; the complete operating responsibility includes their integration. Reconstruction succeeds only when people can do the agreed work with the required data, identity, access and dependencies. Safe activation also has to prevent the predecessor from continuing unauthorized production work. The contract's [service recovery and activation requirements](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#service-recovery-and-activation) govern those boundaries, including source loss and interrupted activation. A safely stopped target is necessary after some failures, but is not successful recovery.

Today the administrator coordinates the installation through documented procedures. Application-internal work must not become manual merely because the installation has a human operator. Automating installation-wide coordination is a separate longer-term goal, not a prerequisite or a new controller required by this philosophy. Human decision and execution time still count towards interruption.

Demonstrate the delivered path with the exact artifacts and interfaces the intended operator uses. Check useful application behavior, not merely that a process started. Exercise the complete claimed failure conditions, including withheld source access where source loss is promised, and record when users can work again and which data returned. Test independent handover with the required artifacts, protected inputs and access, not just delivery of documents. A successor must not depend on the former provider's private machinery.

A demonstration establishes what worked under its conditions, not permanent capability. Versions, dependencies, credentials and people change. Keeping procedures, evidence and handover usable therefore belongs to ordinary operation, with assigned responsibility and resources. Changed prerequisites create uncertainty until the affected path is checked. Versioned code and configuration help make changes reviewable and reproducible; they support traceability and audits without proving compliance.

## Reuse procedures where the economics hold

We need to share the procedures, not necessarily the installation. The same maintained package can operate separate customer environments. Independent changes, recovery and moves can become affordable without proportionally more specialist work, while effective isolation can limit failure propagation. Multiplied single tenancy is one possible result, not a universal topology requirement.

Automation changes which operating models are viable, but its development, coordination and continuing maintenance are costs too. Special configurations can consume the benefit of reuse; fleet management adds shared authority and its own failure risks. **Whether the design is worthwhile depends on its benefit relative to its total cost**, including infrastructure, temporary replacement capacity and the work needed to keep the promised capability usable.

Bartl is an operating philosophy, not a particular runtime or a claim that these practices are new. It does not promise freedom from every dependency or survival of every conceivable failure. Specify what must be withstood, make the arrangements, demonstrate their effect and be honest about what remains. If the capability cannot be sustained, change the service profile or explicitly accept the dependency. The measure is whether the intended team can operate, change, recover and leave within the agreed limits, not a preferred technology or the amount of automation.
