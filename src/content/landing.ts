// SPDX-License-Identifier: CC-BY-4.0
export const landingCopy = {
  en: {
    eyebrow: "Bartl / operating knowledge in code",
    title: "Deliver the application with the knowledge to operate it.",
    lead: "Bartl executes the application-specific work a competent operator would perform using upstream procedures. Reuse what the application already knows; automate only the missing steps and coordination.",
    approachLink: "Explore the approach",
    problem: {
      label: "01 / What Bartl does",
      title: "The operator chooses the task. The package performs the internal steps.",
      lead: "Starting, stopping, backing up, restoring and upgrading are ordinary application operations. They should not require someone to assemble the same specialist knowledge every time.",
      consequence: "People choose the destination, release and timing. The package follows native procedures, coordinates dependencies and checks the result. A usable document service means people can find, read and save their documents, not merely that its processes started.",
    },
    capability: {
      label: "02 / What the operator can expect",
      title: "Working code needs a usable operating path.",
      lead: "A competent administrator must be able to operate the package without private company tools, undocumented intervention or knowledge of its implementation.",
      consequence: "Ask for genuine choices once, derive the remaining values and provide complete handoffs. Keep routine operation separate from preparation and repair. Every added mechanism and prerequisite must be necessary for the supported task; a successful run does not justify unnecessary steps.",
    },
    demonstration: {
      label: "03 / The same native procedure",
      title: "Existing or restored data. The same startup and upgrade.",
      lead: "The application uses existing data. If it is absent, Bartl restores an available backup; when both are confirmed absent, the application initializes. Native startup performs the supported migrations for the selected version. The difference is whether Bartl restored the data first, not another upgrade mechanism.",
      lesson: "For example, a replacement upgrade restores data on an independent target before the selected application version starts. This also exercises recovery. The operator coordinates final state capture, verification and production handover through the supplied procedures.",
    },
    service: { caption: "Illustrative service, not an implemented or qualified package." },
    evidence: {
      label: "An implementation example",
      title: "Make the knowledge executable.",
      lead: "Keycloak illustrates the division of work: PostgreSQL's native tools reconstruct state; Keycloak's startup initializes or migrates it. The package coordinates those steps and opens application access after successful preparation. Its release records identify supported transitions, exercised behavior and limitations.",
      link: "Inspect the Keycloak implementation",
    },
    closing: {
      title: "Operating knowledge belongs in the delivery.",
      detail: "The approach explains the division of work. The contract defines the technical duties and evidence; the guide explains implementation and operation.",
      approach: "Why this approach",
      implement: "Bartlize an application",
      contract: "Read the application contract",
    },
  },
  de: {
    eyebrow: "Bartl / Betriebswissen in Code",
    title: "Die Anwendung liefern. Ihr Betriebswissen gleich mit.",
    lead: "Bartl führt die anwendungsspezifische Arbeit aus, die ein kompetenter Operator nach den Upstream-Verfahren erledigen würde. Vorhandene Fähigkeiten benutzen; nur fehlende Schritte und notwendige Koordination automatisieren.",
    approachLink: "Den Ansatz verstehen",
    problem: {
      label: "01 / Was Bartl tut",
      title: "Der Operator bestimmt die Aufgabe. Das Paket erledigt die internen Schritte.",
      lead: "Starten, Stoppen, Sichern, Wiederherstellen und Aktualisieren sind gewöhnliche Betriebsaufgaben. Dafür sollte nicht jedesmal jemand dasselbe Spezialwissen neu zusammensetzen müssen.",
      consequence: "Menschen wählen Ziel, Version und Zeitpunkt. Das Paket benutzt native Verfahren, koordiniert Abhängigkeiten und prüft das Ergebnis. Eine nutzbare Dokumentenablage bedeutet, Dokumente finden, lesen und speichern zu können, nicht bloß gestartete Prozesse.",
    },
    capability: {
      label: "02 / Was der Betreiber erwarten darf",
      title: "Funktionierender Code braucht einen brauchbaren Bedienweg.",
      lead: "Ein kompetenter Administrator muß das Paket ohne private Firmenwerkzeuge, undokumentierte Eingriffe oder Kenntnis seiner Implementierung betreiben können.",
      consequence: "Echte Entscheidungen einmal abfragen, übrige Werte ableiten und vollständige Übergaben liefern. Gewöhnlichen Betrieb von Vorbereitung und Reparatur trennen. Jeder zusätzliche Mechanismus und jede Voraussetzung muß für die unterstützte Aufgabe notwendig sein; ein erfolgreicher Durchlauf rechtfertigt keine unnötigen Schritte.",
    },
    demonstration: {
      label: "03 / Dasselbe native Verfahren",
      title: "Vorhandene oder wiederhergestellte Daten. Derselbe Start und dasselbe Upgrade.",
      lead: "Die Anwendung verwendet vorhandene Daten. Fehlen sie, stellt Bartl eine verfügbare Sicherung wieder her; fehlen beide nachweislich, initialisiert die Anwendung. Der native Start führt die unterstützten Migrationen für die gewählte Version aus. Der Unterschied ist, ob Bartl die Daten zuvor hergestellt hat, nicht ein anderer Upgrade-Mechanismus.",
      lesson: "Ein Ersatzupdate stellt beispielsweise die Daten auf einem unabhängigen Ziel wieder her, bevor die gewählte Anwendungsversion startet. Das benutzt zugleich den Recovery-Weg. Der Betreiber koordiniert den abschließenden Datenstand, die Prüfung und die Betriebsübernahme über die gelieferten Verfahren.",
    },
    service: { caption: "Beispielhafter Service, kein implementiertes oder qualifiziertes Paket." },
    evidence: {
      label: "Ein Umsetzungsbeispiel",
      title: "Das Wissen ausführbar machen.",
      lead: "Keycloak zeigt die Arbeitsteilung. Native PostgreSQL-Werkzeuge rekonstruieren den Zustand; Keycloaks Start initialisiert oder migriert ihn. Das Paket koordiniert diese Schritte und öffnet den Anwendungszugriff nach erfolgreicher Vorbereitung. Seine Release-Nachweise benennen unterstützte Übergänge, geprüftes Verhalten und Grenzen.",
      link: "Die Keycloak-Implementierung ansehen",
    },
    closing: {
      title: "Betriebswissen gehört zur Lieferung.",
      detail: "Der Ansatz erklärt die Arbeitsteilung. Der Vertrag bestimmt die technischen Pflichten und Nachweise; der Leitfaden beschreibt Umsetzung und Bedienung.",
      approach: "Warum dieser Ansatz (Englisch)",
      implement: "Eine Anwendung bartlisieren (Englisch)",
      contract: "Den Anwendungsvertrag lesen (Englisch)",
    },
  },
} as const;
