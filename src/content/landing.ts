// SPDX-License-Identifier: CC-BY-4.0
export const landingCopy = {
  en: {
    title: "Operational expertise, built in.",
    description: "Bartl delivers applications with the expertise to operate them. Explore how the same startup procedure can install, recover and upgrade an application.",
    promise: [
      ["Install it", "Initializes itself."],
      ["Start it", "Recognizes and uses its existing data."],
      ["Stop it", "Stops safely and preserves its data."],
      ["Back it up", "Produces a consistent, verifiable recovery point."],
      ["Recover it", "Reconstructs itself from backup on fresh infrastructure."],
      ["Upgrade it", "Performs the necessary supported migrations."],
    ],
    applications: [
      {
        name: "Paperless",
        role: "Documents",
        question: "Can you still open the invoice?",
        detail: "The database backup succeeded. So did the file backup. An invoice uploaded between the two appears in the search results, but you can’t open it. Paperless needs a procedure that keeps documents and database entries consistent.",
      },
      {
        name: "Forgejo",
        role: "Git hosting",
        question: "Your repositories survived. What about the issues?",
        detail: "A Git clone won’t bring back pull requests, attachments, permissions or the server’s SSH identity. Recovering a Git hosting service takes more than restoring Git repositories.",
      },
      {
        name: "Keycloak",
        role: "Identity",
        question: "Can the same users still sign in?",
        detail: "Your identity provider is running again. Can people reach the same applications with their existing credentials, authenticators and roles? That depends on what you preserved and how you reconstructed it.",
      },
    ],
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
