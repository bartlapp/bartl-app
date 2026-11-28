<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Bartl: retaining the ability to act

What would operating IT look like if we took resilience and sovereignty seriously?

1. **We need the service, not its current arrangement.**  
   Securely, reliably and economically. Even when something fails or must no longer be used, or we choose to stop using it.

2. **We change our systems constantly. Yet we treat recovery as an exception.**  
   The path we depend on under the most difficult conditions is the one we use least in everyday operation.

3. **Installation, updating and recovery involve much of the same technical work:** bringing together the application, configuration, data and connectivity. Machine interfaces allow us to develop the application, infrastructure and operating procedures together as code. We can apply software engineering to operation: version, review and improve, rather than repeat the same specialist work by hand. **Executable operating knowledge becomes part of the delivered solution.** The gain is not merely speed, but more dependable quality across repeated execution.

4. **Why modify the existing installation when we can produce the next version by rebuilding it?**  
   We build a replacement from a backup, update and check it before it takes over. The recovery path delivers the next production version. We use it for necessary work instead of reserving it for emergencies. The shared implementation connects continuing improvement with regular use that tests whether it works.

5. **Why must that replacement run at the existing provider?**  
   If it can run elsewhere and users can actually continue their work there, we also have a usable way out. Data, keys, infrastructure and required services must be independently available; people need access, authority and resources. If specialists have to assemble these prerequisites afresh each time, we have merely moved the manual work elsewhere.

   **Someone must be responsible for the complete result.** The path must be executed under the claimed conditions through to useful service, checked against agreed interruption, data-loss and protection limits, and maintained in operation. We can then continue working when the existing provider fails and reject its conditions when it still works. The path must overcome the dependency that matters; escaping dependence on a software manufacturer may require different software.

6. **We need to share the procedures, not necessarily the installation.**  
   The same maintained procedures can operate separate customer environments. This can make independent changes, recovery and moves more economical; effective isolation can limit the impact of failures. Automation does not merely save manual steps: it changes which operating models are viable. **Whether the design is worthwhile depends on its benefit relative to its total cost**, including resources, development, coordination and continuing maintenance of the automation itself.

Bartl is an operating philosophy, not a particular runtime or a claim that these practices are new. Taking resilience and sovereignty seriously does not mean eliminating every dependency or surviving every conceivable failure. It means specifying what we need to withstand, making the necessary arrangements, demonstrating that they work, and being honest about the dependencies we retain.

## Possible effects and their prerequisites

Multiplied single tenancy is only one possible consequence. What matters is how each effect arises.

| Possible impact | How it arises |
| --- | --- |
| **More dependable execution** | Verified procedures replace repeated manual assembly. Quality depends more on the shared, maintained implementation and less on each individual execution. |
| **Less separate maintenance work** | Shared technical work is implemented together. Corrections need not be maintained independently in installation, update and restore procedures. |
| **Lower change risk** | A replacement can be built and checked before it takes over. Failures during preparation need not damage the running installation. State transfer and cutover still carry their own risks. |
| **More credible recovery** | Reconstruction is actually used. Problems become visible during planned work rather than only in an emergency. This does not yet establish every failure scenario or recovery time. |
| **Less dependence on individuals, easier handover** | Repeated application knowledge lives in executable procedures. A successor has fewer internal steps to reconstruct. Available artifacts, access and understandable operating interfaces remain prerequisites. |
| **More installations without proportionally more individual work** | The same procedures can be reused. Growth need not produce the same increase in manual technical work. Special configurations and maintenance of shared automation can consume that advantage. |
| **More freedom to change and negotiate** | A usable exit path makes other operating locations accessible and unacceptable conditions rejectable. This improves the ability to act, but guarantees neither lower prices nor better offers. |
| **Better traceability** | Versioned code and configuration make changes more comparable, reviewable and reproducible. This supports handover and audits, but is not proof of compliance. |

## Contributions, operating choices and limits

### What must the application provide?

The infrastructure cannot infer which application data belongs together or how a software version changes it. The application must therefore know its complete state, how to capture it consistently, how to reconstruct it and which migrations it supports. It must distinguish what needs preserving from what can be rebuilt or discarded, and check the result. That knowledge belongs in executable procedures, not in instructions that someone must reinterpret for each installation.

A recovery point contains the application's complete, consistent state, with inventory, compatibility information and integrity checks. Its components form one explicitly identified set and are restored together; an operator must not have to match separate database and file backups. Preserve native formats. Additional packaging needs a concrete benefit, not merely fewer files. The immutable release and target-specific configuration remain separate; required application identity must survive recovery.

The application also declares what its environment must supply: runtime, storage semantics, connectivity and dependencies. Its recovery mechanism should consume that contract rather than depend on a particular provider's implementation.

### What must the infrastructure provide?

Those procedures need an environment in which they can run. The infrastructure must supply the application's declared capabilities through supported machine interfaces. Provider-specific provisioning establishes the target environment without changing the application's reconstruction procedure. Any environment satisfying the contract can be a target, but credentials, capacity, access and provisioning must actually be usable within the required time.

Storage preserves and retrieves the recovery artifact. It need not understand the application. An independent path or object store can suffice if access, durability, overwrite/deletion protection and regulatory requirements are met. Keys must remain available. A checksum cannot prove that the application captured a consistent state.

For provider-loss recovery, both the inputs and the execution path must survive the failure being claimed. A backup unlocked only by the lost provider, or a recovery runner available only inside the lost cluster, fails that test. Moving the dependency into a central control service does not remove it; normal service must not depend on that coordinator's continuous availability either.

Self-healing is not the same as high availability. A single node can restart failed workloads, not survive its own disappearance. The required availability determines redundancy. Neither replacement upgrades nor provider-independent reconstruction universally requires an HA deployment.

### What must the organization provide?

Working application procedures and available infrastructure do not decide which service is needed or who may change it. Someone must remain responsible for the complete service: application, infrastructure, user access and dependencies, including contributions supplied by others. The organization sets the required functionality, protection, interruption, data-loss and cost limits, and provides the authority and resources to meet them. Approval and procurement are part of target readiness. Prepare beforehand whatever cannot be obtained during the permitted interruption.

People decide what should happen, when and at which risk. Each bartlized application executes its supported internal procedures without manual technical intervention, verifies the result and reports success or stops safely. An installation administrator may install and maintain the customer installation by copying and executing documented commands with its versioned customer configuration and checking the documented results. The administrator must not have to invent missing application procedures or manually assemble the application's internal initialization, restore or migration steps.

Automating that administrator's work across the complete customer installation with an installation controller is the long-term goal, not a prerequisite for the current human-operated model. Whether that controller is implemented as a Kubernetes operator or otherwise remains open. Automatic incident decisions are a separate choice; human decision and execution time still count towards the interruption.

Use the same logic and verified artifacts wherever the work is the same. A correction belongs in that shared implementation so the next administrator does not have to rediscover it. Exceptions can require judgment; ordinary cases repeatedly labelled exceptions indicate unfinished engineering.

We need not operate everything ourselves, but must retain the ability to judge and replace what we buy. A successor must be able to operate the environment without depending on the former service provider's central machinery. Replacing a service provider does not necessarily remove a dependency on the software manufacturer; the alternative must address the dependency that matters.

### How do the contributions become a working service?

The boundaries above divide the work, not the outcome. We have to check that the contributions fit together and deliver what people need.

A complete service can contain several applications without making them one upgrade or restore unit. Updating a forge need not reconstruct the same customer's file service. Actual state dependencies determine what must recover together; the complete operating responsibility covers their integration and handover.

Reconstruction alone is not enough. Users still need access, identity and working dependencies. The old installation may also still be serving requests or running background work. Changing DNS does not necessarily withdraw its authority.

Promotion must leave one authoritative production generation. The old copy can remain running if effectively isolated, but must not accept production work or cause unauthorized effects through live dependencies. The application exposes its writers and effects; the surrounding infrastructure enforces the relevant boundaries. Interrupted promotion must not blindly restart the old copy.

If activation cannot be made safe without the source provider's help, the installation does not yet support that provider-loss recovery claim. Stopping safely is necessary, not success. Accepting an older recovery point does not permit continuing split-brain.

### How do we keep that capability usable?

Software versions, dependencies, credentials and the people operating them change. A procedure that worked once can stop being usable even while the current service still runs. Maintaining the capability therefore belongs in ordinary operation: keep procedures current when changing the service, exercise them and correct what no longer works.

Replacement-based updates are a chosen operating practice, not an inevitable consequence of automation. The candidate reconstructed from a backup needs its own mutable state, but can run on the same machine or cluster if capacity permits.

There is a price: extra capacity, copying and migration time, and coordination of writes. If production continues changing, the candidate needs a final restore and renewed checks or a supported catch-up path. After it accepts new writes, the old slot is no longer a lossless fallback.

Use replacement-based upgrades where that cost buys worthwhile recovery evidence. In-place upgrades may also be supported, but do not test restoration; exercise it separately. Neither proves provider independence merely by succeeding inside the same provider.

A demonstration proves what worked under its conditions, not permanent capability. Assign ownership and resources to keeping procedures, dependencies and evidence current. Exercise the complete service under the claimed failure conditions, including withheld source access. Measure when people can work again and which data returned. Test handover rather than merely handing over documents.

### Is it worth maintaining?

Fleet management coordinates the repetition, but brings its own costs and shared authority risks. Separate customer installations are a tradeoff, not a universal topology requirement.

If we cannot sustain the promised capability, change the service profile or explicitly accept the dependency. Do not advertise a capability that exists only when the right specialist intervenes. The measure is whether the intended team can operate, change, recover and leave within the agreed limits, not a preferred technology or the amount of automation.

Bartl's startup pattern is one implementation mechanism: use existing state through normal native startup; when state is absent, restore an available backup or initialize. Native startup performs supported migration. Failed observation or a failed native transition stops the affected startup or transition visibly rather than authorizing initialization or automatic repair. The [detailed contracts](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) distinguish application duties, service recovery requirements and the additional goal of automated execution; implementations still have to demonstrate the capability they claim.
