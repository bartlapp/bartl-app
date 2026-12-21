<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# One installation, four services

ACME uses Paperless to manage documents and Forgejo to develop software. Employees sign in to both through Keycloak. Each application backs up to its own repository on the same Restic endpoint.

ACME wants to move its applications to new infrastructure. **What should employees notice when they sign in again?**

The same accounts should open the same documents and repositories, with the same permissions. Someone who could only read a document yesterday must not be able to edit it today.

## What moves?

| Cluster | Before the move                      | After the move                  |
| ------- | ------------------------------------ | ------------------------------- |
| A       | Restic and three backup repositories | Unchanged                       |
| B       | Keycloak, Paperless and Forgejo      | Retired                         |
| C       | Empty                                | Keycloak, Paperless and Forgejo |

The [installation record](installation-contract.md#what-changes-and-what-stays-the-same) identifies the applications, their releases and how they connect. Only the deployments change. The backups preserve the users' work.

## Why does the order matter?

Paperless and Forgejo rely on Keycloak. The operator closes them to new work first, takes their final backups, then takes Keycloak's final backup. No application may resume writing on B after its final backup.

On C, the order reverses. Access to Restic and the decryption keys must work before anyone can sign in through Keycloak. The operator starts Keycloak first, then Paperless and Forgejo, using the same releases on fresh storage. Each application restores its own data during startup.

The operator checks sign-in, data and permissions under restricted access. Only once B can no longer do production work and the checks pass does the operator [switch users to C](operator-manual.md#service-recovery-and-activation).

## Would tomorrow's recovery work?

An employee files a new document. A developer pushes a commit. Both can see their work.

Now let the backup schedules run. **Can we retrieve that document and that commit from the new backups?**

That's how we check that ACME can keep working, not just recover yesterday's data. The [integration tests](../tests/integration/README.md) show how to exercise this example.
