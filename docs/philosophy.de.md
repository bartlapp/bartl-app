<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Bartl: Betriebswissen mitliefern

## Was Bartl tut

Bartl macht die anwendungsspezifische Arbeit eines kompetenten Operators ausführbar. Ausgangspunkt sind die unterstützten Upstream-Verfahren für Start, Stop, Sicherung, Wiederherstellung und Upgrades. Wir benutzen, was die Anwendung bereits beherrscht, und ergänzen nur fehlende Automation oder notwendige Koordination. Bartl bezeichnet diese mitgelieferte Betriebsfähigkeit des Dienstes, nicht eine darüberliegende Werkzeugkette zur Verwaltung von Kundeninstallationen.

Ein Operator weiß beispielsweise, welche Daten zusammengehören, welche Komponenten für eine Sicherung laufen müssen und wann eine Anwendung nach einer Migration wieder nutzbar ist. Dieses Wissen soll nicht bei jeder Durchführung neu aus Anleitungen und Erfahrung zusammengesetzt werden müssen. Es gehört in die Anwendung oder ihr gepflegtes Betriebspaket. **Das ausführbare Betriebswissen wird Teil der gelieferten Lösung.**

Bartl erfindet dafür keinen parallelen Lifecycle. Native Initialisierung, Prozeßsteuerung, Sicherung und Migration bleiben für die Arbeit zuständig, die sie bereits beherrschen. Jeder eigene Mechanismus muß eine notwendige Operatorhandlung automatisieren oder eine konkrete Lücke im unterstützten Verfahren schließen. Die gemeinsame Implementierung läßt sich versionieren, prüfen und verbessern; eine Korrektur hilft bei jeder weiteren Ausführung.

## Was der Betreiber erwarten darf

Der Mensch entscheidet über Ziel, Softwareversion, Zeitpunkt und akzeptiertes Risiko. Die Lösung führt ihre anwendungsinternen Schritte aus, prüft das Ergebnis und meldet Fehler, statt fehlende technische Arbeit an den Menschen zurückzugeben. Die Bereitstellung der erklärten Umgebung und die Koordination zwischen Anwendungen bleiben beim Betreiber, über dokumentierte Schnittstellen.

Ein kompetenter Administrator muß das Paket eigenständig benutzen können, ohne private Firmenwerkzeuge, undokumentierte Eingriffe oder Kenntnis seiner Implementierung. Er benötigt einen vollständigen Bedienweg mit beschaffbaren Release-Artefakten, klaren Voraussetzungen und brauchbaren Ergebniskontrollen. Echte Eingaben werden einmal gewählt, ableitbare Werte berechnet und gespeicherte Entscheidungen beim Fortsetzen wiederverwendet. Gewöhnliche Bedienung bleibt von Vorbereitung und Reparatur getrennt; verlinkte Verfahren müssen ohne fehlende Zwischenschritte zusammenpassen.

**Funktionieren allein genügt nicht.** Auch jeder auferlegte Bedienungsschritt und jede Voraussetzung muß für die unterstützte Aufgabe notwendig sein. Eine zusätzliche Steuerungsschicht macht einen umständlichen Betriebsweg nicht fertig. Geprüft wird der tatsächlich gelieferte Weg mit den vorgesehenen Artefakten und Schnittstellen, bis zur nutzbaren Anwendung. Das ist der Lieferanspruch, keine pauschale Aussage über den Stand jedes vorhandenen Pakets.

## Dieselbe Mechanik für vorhandene und wiederhergestellte Daten

Beim Start verwendet die Anwendung ihren vorhandenen Datenbestand. Fehlt er, stellt Bartl eine verfügbare Sicherung wieder her. Sind Daten und Sicherung nachweislich nicht vorhanden, initialisiert die Anwendung ihren Anfangszustand. Ein fehlgeschlagener Zugriff ist kein Nachweis für Abwesenheit.

**Vorhandene und wiederhergestellte Daten durchlaufen denselben nativen Start einschließlich der unterstützten Migrationen für die gewählte Softwareversion.** Der Unterschied ist, ob Bartl den Datenbestand zuvor hergestellt hat. Der Operator wählt die Zielversion, nicht die erforderlichen internen Migrationsschritte. Ein Restore begründet keinen zweiten Upgrade-Mechanismus.

So kann ein Ersatzupdate zugleich den Wiederherstellungsweg benutzen. Bartl stellt den gesicherten Datenbestand auf einem unabhängigen Ziel wieder her; die gewünschte Anwendungsversion startet und aktualisiert ihn mit ihrem nativen Verfahren. Der Betreiber koordiniert den abschließenden Datenstand, die Prüfung und die Betriebsübernahme. Die Anwendungsdaten werden migriert; alte Deployment- oder Controller-Ressourcen müssen dafür nicht in die neue Installation übernommen werden.

Diese Betriebsfähigkeit ermöglicht auch den Wiederaufbau an einem anderen geeigneten Ort. Die technischen Pflichten und ihre Nachweise stehen im [Anwendungsvertrag](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md), die Umsetzung und Bedienverfahren im [Implementierungsleitfaden](https://github.com/bartlapp/bartl-app/blob/main/docs/how-to-bartlize.md).
