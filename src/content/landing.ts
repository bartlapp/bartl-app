// SPDX-License-Identifier: CC-BY-4.0
export const landingCopy = {
  en: {
    title: "Operational expertise, built in.",
    description:
      "Bartl delivers applications with the expertise to operate them. Explore how the same startup procedure can install, recover and upgrade an application.",
    opening: {
      headline: ["Operational", "expertise,", "built in."],
      lead: "Installing software has become remarkably easy. Operating it reliably throughout its lifetime hasn’t.",
      effort:
        "Even an administrator who knows an application inside out still has to automate backups, coordinate dependencies, test recovery and maintain those procedures across releases.",
      question:
        "Why should every organization operating the same application have to do that work independently?",
      answer: "Bartl does that work once and delivers it with the software.",
      demo: "See how it works",
      applications: "Explore the applications",
    },
    upgrade: {
      label: "Recovery by design",
      heading: [
        "What if your next upgrade were a",
        "disaster recovery exercise?",
      ],
      situation:
        "You want to upgrade your document management system. You have a backup, a new server and the new release.",
      question:
        "What if you could simply install the new release on the new server and start it?",
      result:
        "The application finds its backup, reconstructs its data and performs the supported migrations. You open yesterday’s invoice. The original, the metadata, the permissions. It’s all there. You file another one.",
      lesson:
        "You’ve just exercised the recovery procedure you’ll need when disaster strikes.",
      decision: [
        "You decide",
        "what, where and when.",
        "The application knows",
        "how.",
      ],
    },
    model: {
      label: "A common operating model",
      heading: [
        "Why learn a different operating model for",
        "every application?",
      ],
      familiar:
        "Consider what you already know about an unfamiliar application running on Kubernetes. You can inspect its workloads, obtain logs, restart components and observe a rollout.",
      challenge: "Now try to recover it.",
      questions:
        "Which data belongs together? Which processes must stop? In what order? Which keys must survive? Which migrations need to run? How do you know the recovery succeeded?",
      difference:
        "Suddenly, practically everything is application-specific again.",
      answer: "This is where Bartl begins.",
      columns: ["You want to…", "A Bartlized application…"],
      examples: ["Different applications.", "Different expertise."],
      lesson:
        "The operating model is common. The expertise behind it is application-specific.",
      takeaway:
        "Learn to operate one Bartlized application. Know how to approach operating them all.",
      contract: "What makes an application Bartlized?",
    },
    installation: {
      label: "From applications to installations",
      heading: ["Now put them", "together."],
      situation:
        "Imagine a company called ACME. Its employees manage documents with Paperless and develop software with Forgejo. They sign in through Keycloak. Each application backs up to its own repository on a Restic server.",
      question:
        "What would it take to reconstruct ACME’s entire digital working environment?",
      lesson:
        "The packages preserve the operational expertise. The installation record preserves the installation-specific knowledge.",
      takeaway: "Neither should have to be engineered again when we rebuild.",
      contract: "What defines an installation?",
    },
    verify: {
      heading: ["How do we know", "it works?"],
      handover:
        "Give another administrator the software, the installation record, the public operating instructions and authorized access to the independently preserved backups, credentials and keys.",
      target: "Give them suitable infrastructure.",
      conditions: [
        "Don’t give them the original installation.",
        "Don’t let them call the person who built it.",
      ],
      work: "Can ACME’s employees sign in again? Open yesterday’s documents? Push another commit? Still enforce the same permissions?",
      tomorrow: "And tomorrow, can we recover the work they did today?",
      test: "That’s the test.",
      example: "Reference installation",
      checks: "Integration tests",
    },
    explore: {
      heading: "Try it yourself.",
      start:
        "Choose an application. Install it. Put some data into it. Back it up.",
      recover: "Then reconstruct it somewhere else.",
      releases:
        "See each release for supported configurations, tested behavior and limitations.",
      storage: "Backup storage",
      missing: "Your application isn’t here?",
      author: "How to Bartlize it",
    },
    promise: [
      ["Install it", "Initializes itself."],
      ["Start it", "Recognizes and uses its existing data."],
      ["Stop it", "Stops safely and preserves its data."],
      ["Back it up", "Produces a consistent, verifiable recovery point."],
      [
        "Recover it",
        "Reconstructs itself from backup on fresh infrastructure.",
      ],
      ["Upgrade it", "Performs the necessary supported migrations."],
    ],
    applications: [
      {
        name: "Paperless",
        role: "Documents",
        question: "Can you still open the invoice?",
        detail:
          "The database backup succeeded. So did the file backup. An invoice uploaded between the two appears in the search results, but you can’t open it. Paperless needs a procedure that keeps documents and database entries consistent.",
      },
      {
        name: "Forgejo",
        role: "Git hosting",
        question: "Your repositories survived. What about the issues?",
        detail:
          "A Git clone won’t bring back pull requests, attachments, permissions or the server’s SSH identity. Recovering a Git hosting service takes more than restoring Git repositories.",
      },
      {
        name: "Keycloak",
        role: "Identity",
        question: "Can the same users still sign in?",
        detail:
          "Your identity provider is running again. Can people reach the same applications with their existing credentials, authenticators and roles? That depends on what you preserved and how you reconstructed it.",
      },
    ],
  },
  de: {
    title: "Betriebswissen. Eingebaut.",
    description:
      "Bartl liefert das Betriebswissen mit der Anwendung. Probieren Sie aus, wie dasselbe Startverfahren die Anwendung installiert, wiederherstellt und aktualisiert.",
    opening: {
      headline: ["Betriebswissen.", "", "Eingebaut."],
      lead: "Software ist heute schnell installiert. Sie über Jahre zuverlässig zu betreiben, ist eine andere Sache.",
      effort:
        "Selbst wer eine Anwendung in- und auswendig kennt, muß Backups automatisieren, Abhängigkeiten klären, die Wiederherstellung erproben und die Verfahren von Release zu Release pflegen.",
      question:
        "Warum sollte jedes Unternehmen, das dieselbe Anwendung betreibt, diese Arbeit noch einmal leisten?",
      answer:
        "Bartl macht diese Arbeit einmal und liefert das Ergebnis mit der Software.",
      demo: "So funktioniert’s",
      applications: "Zu den Anwendungen",
    },
    upgrade: {
      label: "Wiederherstellung von Anfang an",
      heading: [
        "Was wäre, wenn Sie beim nächsten Upgrade gleich den",
        "Ernstfall proben?",
      ],
      situation:
        "Sie wollen Ihr Dokumentenarchiv auf den neuesten Stand bringen. Sie haben ein Backup, einen neuen Server und das neue Release.",
      question:
        "Wie wäre es, wenn Sie auf dem neuen Server einfach die neue Version installieren und starten könnten?",
      result:
        "Die Anwendung findet ihr Backup, stellt die Daten wieder her und führt die unterstützten Migrationen aus. Sie öffnen die Rechnung von gestern. Das Original, die Metadaten, die Berechtigungen. Alles da. Sie legen die nächste Rechnung ab.",
      lesson:
        "Sie haben gerade das Verfahren erprobt, auf das Sie bei einem Ausfall angewiesen sind.",
      decision: [
        "Sie entscheiden,",
        "was, wo und wann.",
        "Die Anwendung weiß,",
        "wie.",
      ],
    },
    model: {
      label: "Ein gemeinsames Betriebsmodell",
      heading: [
        "Warum beim Betrieb jeder neuen Anwendung",
        "von vorn anfangen?",
      ],
      familiar:
        "Eine Anwendung läuft auf Kubernetes. Selbst wenn Sie sie zum ersten Mal sehen, wissen Sie, wie Sie die Workloads prüfen, Logs lesen, Komponenten neu starten und einen Rollout verfolgen.",
      challenge: "Und wie stellen Sie die Anwendung wieder her?",
      questions:
        "Welche Daten gehören zusammen? Welche Prozesse müssen Sie anhalten? In welcher Reihenfolge? Welche Schlüssel brauchen Sie noch? Welche Migrationen stehen an? Woran erkennen Sie, daß die Wiederherstellung gelungen ist?",
      difference:
        "Plötzlich hängt fast jede Antwort von der einzelnen Anwendung ab.",
      answer: "Hier setzt Bartl an.",
      columns: ["Sie wollen die Anwendung…", "Eine Anwendung mit Bartl…"],
      examples: ["Andere Anwendungen.", "Anderes Fachwissen."],
      lesson:
        "Das Betriebsmodell ist für alle Anwendungen gleich. Das nötige Fachwissen bringt jede selbst mit.",
      takeaway:
        "Wer eine Anwendung mit Bartl betreibt, findet sich auch bei der nächsten zurecht.",
      contract: "Was muß eine Anwendung mit Bartl leisten? (EN)",
    },
    installation: {
      label: "Von der Anwendung zur Installation",
      heading: ["Und wie funktioniert das", "Zusammenspiel?"],
      situation:
        "Beim fiktiven Unternehmen ACME verwalten die Mitarbeiter ihre Dokumente in Paperless und entwickeln Software mit Forgejo. An beiden Anwendungen melden sie sich über Keycloak an. Jede Anwendung sichert ihre Daten in ein eigenes Repository auf einem Restic-Server.",
      question:
        "Was brauchen Sie, um die gesamte digitale Arbeitsumgebung von ACME wiederherzustellen?",
      lesson:
        "Die Pakete bringen das Betriebswissen für die einzelnen Anwendungen mit. Die Installationsbeschreibung hält fest, wie sie bei ACME zusammenarbeiten.",
      takeaway:
        "Beides sollten Sie beim Wiederaufbau nicht erst herausfinden müssen.",
      contract: "Was macht eine Installation aus? (EN)",
    },
    verify: {
      heading: ["Woher wissen wir, daß es", "funktioniert?"],
      handover:
        "Geben Sie einem anderen Administrator die Software, die Installationsbeschreibung und die öffentlichen Betriebsanleitungen. Verschaffen Sie ihm Zugang zu den unabhängig verwahrten Backups, Zugangsdaten und Schlüsseln.",
      target: "Stellen Sie ihm geeignete Infrastruktur zur Verfügung.",
      conditions: [
        "Aber keinen Zugriff auf die bisherige Installation.",
        "Und keine Hilfe von dem, der sie eingerichtet hat.",
      ],
      work: "Können sich die Mitarbeiter von ACME wieder anmelden? Die Dokumente von gestern öffnen? Einen neuen Commit pushen? Gelten noch dieselben Berechtigungen?",
      tomorrow:
        "Und läßt sich morgen auch die Arbeit von heute wiederherstellen?",
      test: "Das ist der Maßstab.",
      example: "Beispielinstallation (EN)",
      checks: "Integrationstests (EN)",
    },
    explore: {
      heading: "Probieren Sie es aus.",
      start:
        "Installieren Sie eine Anwendung Ihrer Wahl. Legen Sie etwas ab, das Sie behalten wollen. Machen Sie ein Backup.",
      recover: "Und dann stellen Sie die Anwendung woanders wieder her.",
      releases:
        "Bei jedem Release finden Sie die unterstützten Konfigurationen, die Prüfergebnisse und die Grenzen der Erprobung. Die Paketdokumentation ist auf Englisch.",
      storage: "Backup-Speicher",
      missing: "Ihre Anwendung fehlt?",
      author: "So bauen Sie ein Bartl-Paket (EN)",
    },
    promise: [
      ["installieren", "richtet sich beim ersten Start selbst ein."],
      ["starten", "erkennt und nutzt ihre vorhandenen Daten."],
      ["anhalten", "beendet den Betrieb geordnet und erhält die Daten."],
      [
        "sichern",
        "erstellt einen konsistenten, überprüfbaren Wiederherstellungspunkt.",
      ],
      [
        "wiederherstellen",
        "baut sich auf neuer Infrastruktur aus dem Backup wieder auf.",
      ],
      [
        "aktualisieren",
        "migriert die Daten beim Start, sofern sie den Versionswechsel unterstützt.",
      ],
    ],
    applications: [
      {
        name: "Paperless",
        role: "Dokumente",
        question: "Läßt sich die Rechnung noch öffnen?",
        detail:
          "Erst haben Sie die Dateien gesichert, dann die Datenbank. Beide Backups waren erfolgreich. Die Rechnung, die dazwischen einging, finden Sie nach der Wiederherstellung in der Suche. Öffnen können Sie sie nicht. Paperless muß Dateien und Datenbank konsistent sichern.",
      },
      {
        name: "Forgejo",
        role: "Git-Hosting",
        question: "Die Repositories sind wieder da. Und die Issues?",
        detail:
          "Ein Git-Klon bringt weder Pull Requests noch Anhänge, Berechtigungen oder den SSH-Hostschlüssel des Servers zurück. Um den Git-Dienst wiederherzustellen, brauchen Sie mehr als seine Repositories.",
      },
      {
        name: "Keycloak",
        role: "Anmeldung",
        question: "Können sich dieselben Benutzer wieder anmelden?",
        detail:
          "Der Anmeldedienst läuft wieder. Erreichen die Benutzer mit ihren bisherigen Zugangsdaten, zweiten Faktoren und Rollen noch dieselben Anwendungen? Das hängt davon ab, was Sie gesichert und wie Sie es wiederhergestellt haben.",
      },
    ],
  },
} as const;
