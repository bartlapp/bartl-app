// SPDX-License-Identifier: CC-BY-4.0
import type { Lang } from "@/i18n/ui";

// Keep the scenario independent of translation order. The older Keycloak
// backup takes a detour through mismatch before repeating the access check.
export const sequence = [
  ["start", 0],
  ["invoice", 0],
  ["commit", 0],
  ["backup", 0],
  ["lost", 1],
  ["empty", 2],
  ["identity", 2],
  ["archive", 2],
  ["git", 3],
  ["mismatch", 3],
  ["verified", 3],
  ["working", 4],
  ["saved", 4],
  ["done", 4],
] as const;
export type Step = (typeof sequence)[number][0];
type Scene = [title: string, explanation: string, action: string];

export const scenes: Record<Lang, Record<Step, Scene>> = {
  en: {
    start: [
      "Give ACME something to lose.",
      "Alex can file invoices. Sam can read them and push code to Forgejo. Both use the same sign-in service.",
      "File invoice #104",
    ],
    invoice: [
      "Invoice #104 filed.",
      "Paperless holds the original PDF, its metadata and the permissions. Now Sam has a change to make in the private repository.",
      "Push commit a17f02",
    ],
    commit: [
      "Both changes are live.",
      "Invoice #104 and commit a17f02 are on server B. Neither change is in a backup yet.",
      "Run the scheduled backups",
    ],
    backup: [
      "Three recovery points.",
      "Each package captures its own state. Server A now holds the documents, Git history and the sign-in configuration in separate repositories.",
      "Simulate loss of server B",
    ],
    lost: [
      "Server B is gone.",
      "Nobody can sign in. The independent backups, packages, installation record and keys are still available. You can reach the backups without Keycloak.",
      "Supply a new server",
    ],
    empty: [
      "Server C is empty.",
      "Start with Keycloak. Forgejo was registered at 09:00. Which Keycloak backup will you restore?",
      "Restore Keycloak · 10:00",
    ],
    identity: [
      "Keycloak is running.",
      "Restore Paperless from its own backup. The package brings back the database and files that belong together.",
      "Restore Paperless",
    ],
    archive: [
      "Invoice #104 is back.",
      "The document and its access rules are in place. Now bring back the Git repositories, issues, attachments and permissions.",
      "Restore Forgejo",
    ],
    git: [
      "All three services are running.",
      "Is that enough? Test Sam’s company account against both applications before letting everyone back in.",
      "Sign in and check access",
    ],
    mismatch: [
      "Forgejo sign-in failed.",
      "Sam can open the invoice. But the 08:00 Keycloak backup predates Forgejo’s registration. Rebuild Keycloak on fresh storage from the 10:00 point, then test again.",
      "Recover Keycloak · 10:00",
    ],
    verified: [
      "Sam can work again.",
      "Sam can open invoice #104 but cannot edit it. Commit a17f02 is present. With B gone and access verified, you switch users to C.",
      "File #105 and push b82d31",
    ],
    working: [
      "New work on server C.",
      "Alex filed invoice #105. Sam pushed b82d31. The 10:00 backups would still lose both changes.",
      "Run the next backups",
    ],
    saved: [
      "The backups completed.",
      "Let’s check the new recovery points on separate storage. Can we retrieve both changes without relying on the running applications?",
      "Recover the new work",
    ],
    done: [
      "Today’s work came back.",
      "Invoice #105 opens with the right permissions. The private repository contains commit b82d31. The replacement can protect new work as well as recover old work.",
      "Repeat the exercise",
    ],
  },
  de: {
    start: [
      "Ein Arbeitstag bei ACME.",
      "Alex legt Rechnungen ab. Sam darf sie lesen und Code in Forgejo einchecken. Beide melden sich über Keycloak an.",
      "Rechnung Nr. 104 ablegen",
    ],
    invoice: [
      "Die Rechnung ist abgelegt.",
      "Paperless verwahrt die PDF-Datei, die Metadaten und die Berechtigungen. Jetzt hat Sam eine Änderung für das private Git-Repository.",
      "Commit a17f02 pushen",
    ],
    commit: [
      "Beide Änderungen sind da.",
      "Rechnung Nr. 104 und Commit a17f02 liegen auf Server B. Im letzten Backup fehlt noch beides.",
      "Planmäßige Backups ausführen",
    ],
    backup: [
      "Drei Anwendungen, drei Backups.",
      "Jede Anwendung sichert ihre eigenen Daten. Auf Server A liegen jetzt die Dokumente, die Git-Historie und die Anmeldekonfiguration in getrennten Repositories.",
      "Ausfall von Server B simulieren",
    ],
    lost: [
      "Server B ist ausgefallen.",
      "Niemand kann sich anmelden. Pakete, Installationsbeschreibung, Schlüssel und Backups sind noch da. Auf die Backups können Sie auch ohne Keycloak zugreifen.",
      "Ersatzserver bereitstellen",
    ],
    empty: [
      "Server C ist leer.",
      "Beginnen Sie mit Keycloak. Forgejo wurde dort um 09:00 Uhr registriert. Welches Backup von Keycloak spielen Sie ein?",
      "Keycloak von 10:00 Uhr einspielen",
    ],
    identity: [
      "Keycloak läuft.",
      "Jetzt ist Paperless an der Reihe. Das Paket stellt die Datenbank und die zugehörigen Dateien aus seinem Backup wieder her.",
      "Paperless wiederherstellen",
    ],
    archive: [
      "Rechnung Nr. 104 ist zurück.",
      "Das Original und die Zugriffsrechte sind wieder da. Jetzt fehlen noch die Git-Repositories mit Issues, Anhängen und Berechtigungen.",
      "Forgejo wiederherstellen",
    ],
    git: [
      "Alle drei Dienste laufen.",
      "Reicht das? Prüfen Sie mit Sams Firmenkonto den Zugriff auf beide Anwendungen, bevor Sie den Betrieb wieder freigeben.",
      "Anmelden und Zugriff prüfen",
    ],
    mismatch: [
      "Forgejo lehnt die Anmeldung ab.",
      "Sam kann die Rechnung öffnen. Doch um 08:00 Uhr kannte Keycloak Forgejo noch nicht. Stellen Sie Keycloak auf leerem Speicher mit dem Backup von 10:00 Uhr wieder her.",
      "Keycloak von 10:00 Uhr einspielen",
    ],
    verified: [
      "Sam kann weiterarbeiten.",
      "Sam darf Rechnung Nr. 104 öffnen, aber nicht ändern. Commit a17f02 ist da. Server B ist außer Betrieb. Nach der Prüfung schalten Sie auf C um.",
      "Nr. 105 ablegen und b82d31 pushen",
    ],
    working: [
      "Neue Arbeit auf Server C.",
      "Alex hat Rechnung Nr. 105 abgelegt, Sam den Commit b82d31 gepusht. In den Backups von 10:00 Uhr fehlt beides.",
      "Nächste Backups ausführen",
    ],
    saved: [
      "Die Backups sind fertig.",
      "Prüfen Sie die neuen Backups auf separatem Speicher. Bekommen Sie beide Änderungen auch ohne die laufenden Anwendungen zurück?",
      "Neue Arbeit wiederherstellen",
    ],
    done: [
      "Auch die neue Arbeit ist da.",
      "Die Berechtigungen für Rechnung Nr. 105 stimmen. Im privaten Repository liegt Commit b82d31. Die neue Installation sichert also auch die Arbeit nach dem Umzug.",
      "Übung wiederholen",
    ],
  },
};

export const diagram = {
  en: {
    phases: [
      "A working day",
      "Infrastructure loss",
      "Reconstruction",
      "Verification",
      "Tomorrow’s recovery",
    ],
    server: "Application server B",
    lost: "Server B · Lost",
    replacement: "Replacement server C",
    unavailable: "Unavailable",
    missing: "Not restored",
    restored: "Restored",
    signIn: "Sign-in",
    failed: "Sign-in failed",
    invoice: "Invoice #",
    documents: "Documents",
    code: "Git hosting",
    repos: "Three independent repositories",
    verified: "New work verified",
  },
  de: {
    phases: [
      "Im Betrieb",
      "Ausfall",
      "Wiederaufbau",
      "Zugriff prüfen",
      "Das nächste Backup",
    ],
    server: "Anwendungsserver B",
    lost: "Server B · Ausgefallen",
    replacement: "Ersatzserver C",
    unavailable: "Ausgefallen",
    missing: "Fehlt noch",
    restored: "Stand",
    signIn: "Anmeldung",
    failed: "Kein Zugang",
    invoice: "Rechnung ",
    documents: "Dokumente",
    code: "Git-Hosting",
    repos: "Drei getrennte Repositories",
    verified: "Neue Arbeit geprüft",
  },
};
