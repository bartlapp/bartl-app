// SPDX-License-Identifier: CC-BY-4.0
export const landingCopy = {
  en: {
    eyebrow: "Bartl / operating knowledge in code",
    title: "Deliver the application with the knowledge to operate it.",
    lead: "Even if you know an application inside out, you still have to automate backups, test recovery and maintain those procedures across releases. Bartl delivers that work with the software so every organization can reuse it.",
    approachLink: "Explore the approach",
    problem: {
      label: "01 / What Bartl does",
      title: "Can people work with their documents again?",
      lead: "After a restore, the server may be running while files are missing or permissions are wrong. A successful database restore alone won't tell you.",
      consequence: "The package coordinates the backup of data that belongs together. After recovery, check what users can do: find a document, open the original and save a change with the right permissions.",
    },
    capability: {
      label: "02 / What the operator can expect",
      title: "Another administrator can take over.",
      lead: "Which processes must stop for a backup? Which must keep running? The package handles those details, so the next administrator doesn't have to rediscover them.",
      consequence: "You choose the destination, release and timing. With the documented prerequisites, credentials and recovery inputs, you can follow the public instructions without private tools or a call to the original installer.",
    },
    demonstration: {
      label: "03 / Recovery and upgrades",
      title: "One startup procedure for existing and restored data.",
      lead: "The application uses its existing data. On an empty target the package restores the latest verified backup. It starts from scratch only if no store is configured or a check confirms there is no backup. A failed check stops startup.",
      lesson: "The selected release runs the same migrations either way. Upgrading on fresh infrastructure also exercises recovery. You verify the result and decide when to switch production over.",
    },
    service: { caption: "Illustrative document service. See individual releases for tested configurations." },
    evidence: {
      label: "An implementation example",
      title: "How Keycloak gets its data back",
      lead: "PostgreSQL restores the database. Keycloak migrates it on startup if necessary. The package coordinates both steps and opens access only after they succeed. The release records show which upgrades and recovery paths were tested.",
      link: "Explore Bartlized Keycloak",
    },
    closing: {
      title: "Expertise is still valuable. Bartl makes its results reusable.",
      detail: "Read the reasoning or check the requirements a release must meet.",
      approach: "Why this approach",
      contract: "Read the application contract",
    },
  },
  de: {
    eyebrow: "Bartl / Betriebswissen in Code",
    title: "Die Anwendung liefern. Ihr Betriebswissen gleich mit.",
    lead: "Auch wer eine Anwendung in- und auswendig kennt, muß Sicherungen automatisieren, die Wiederherstellung erproben und die Verfahren über viele Versionen hinweg pflegen. Bartl liefert diese Verfahren mit der Software. So muß nicht jede Organisation dieselbe Arbeit leisten.",
    approachLink: "Den Ansatz verstehen",
    problem: {
      label: "01 / Was Bartl tut",
      title: "Können Sie Ihre Dokumente wieder bearbeiten?",
      lead: "Nach einer Wiederherstellung kann der Server laufen, obwohl Dateien fehlen oder Zugriffsrechte nicht stimmen.",
      consequence: "Das Paket sichert die Dokumente samt Datenbank und Berechtigungen. Prüfen Sie nach der Wiederherstellung, ob Benutzer mit den passenden Rechten ein Dokument finden, das Original öffnen und Änderungen speichern können.",
    },
    capability: {
      label: "02 / Was der Betreiber erwarten darf",
      title: "Ein anderer Administrator kann übernehmen.",
      lead: "Welche Prozesse müssen für die Sicherung anhalten, welche weiterlaufen? Das Paket koordiniert diese Schritte. Der nächste Administrator muß sich das Wissen nicht neu erarbeiten.",
      consequence: "Sie wählen Ziel, Version und Zeitpunkt. Mit der beschriebenen Infrastruktur, den Zugängen und den Sicherungen können Sie der öffentlichen Anleitung folgen. Dafür brauchen Sie weder interne Werkzeuge noch Hilfe vom ursprünglichen Administrator.",
    },
    demonstration: {
      label: "03 / Wiederherstellung und Upgrade",
      title: "Ein Startverfahren für vorhandene und wiederhergestellte Daten",
      lead: "Die Anwendung nutzt vorhandene Daten. Fehlen sie, spielt das Paket die letzte geprüfte Sicherung ein. Nur wenn kein Sicherungsspeicher eingerichtet ist oder dort nachweislich keine Sicherung vorliegt, legt die Anwendung neue Daten an. Schlägt die Prüfung fehl, bricht der Start ab.",
      lesson: "Die gewählte Version führt in beiden Fällen dieselben Migrationen aus. Mit einem Upgrade auf neuer Infrastruktur erproben Sie also auch die Wiederherstellung. Sie prüfen das Ergebnis und entscheiden, wann Sie den Betrieb umstellen.",
    },
    service: { caption: "Die Dokumentenablage dient als Beispiel. Die geprüften Konfigurationen stehen beim jeweiligen Release." },
    evidence: {
      label: "Ein Beispiel aus der Praxis",
      title: "Wie Keycloak seine Daten zurückbekommt",
      lead: "PostgreSQL stellt die Datenbank wieder her. Beim Start migriert Keycloak die Daten, falls nötig. Erst dann öffnet das Paket den Zugang. Die Release-Nachweise zeigen, welche Upgrades und Wiederherstellungen erprobt wurden.",
      link: "Zum Keycloak-Paket (Englisch)",
    },
    closing: {
      title: "Fachwissen bleibt wertvoll. Bartl macht die Arbeit der Experten für andere nutzbar.",
      detail: "Lesen Sie die Begründung oder prüfen Sie, welche Anforderungen ein Release erfüllen muß.",
      approach: "Warum dieser Ansatz (Englisch)",
      contract: "Den Anwendungsvertrag lesen (Englisch)",
    },
  },
} as const;
