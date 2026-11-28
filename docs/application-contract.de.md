<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Anwendungsvertrag

Dieser Vertrag bestimmt Anwendungsverhalten, eigenständig benutzbare Verfahren und ihre Qualifikation. [Service-Recovery und Aktivierung](#service-recovery-und-aktivierung) regelt die technische Übergabe zwischen Paket und Betreiber beim Ersatz einer Installation. Die [Philosophie](https://github.com/bartlapp/bartl-app/blob/main/docs/philosophy.de.md) erklärt den Zweck; [Eine Anwendung bartlisieren](https://github.com/bartlapp/bartl-app/blob/main/docs/how-to-bartlize.md) erklärt die Umsetzung. Pakete verantworten ihre unterstützten Konfigurationen, Verfahren und Release-Nachweise. Maßgeblich ist die [englische Fassung](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md).

Menschen wählen Ziel, Version, Zeitpunkt und akzeptiertes Risiko. Die Anwendung oder ihr Betriebspaket führt die anwendungsspezifische Arbeit mit unterstützten Upstream-Verfahren aus und ergänzt nur fehlende Automation und notwendige Koordination. Der Betreiber liefert die erklärte Umgebung und koordiniert Abhängigkeiten, Quellstillsetzung und Produktionsaktivierung über dokumentierte Schnittstellen, ohne fehlende Anwendungsmechanik erfinden zu müssen.

## Anwendungsvertrag und Qualifikation

Der Vertrag gilt für eine logische Anwendungsinstanz, nicht unabhängig für jeden Prozeß oder jede Replika. Er schreibt weder Kubernetes noch gemeinsame Runtime, Controller oder Sidecar vor. Native Skalierung, unabhängige Komponenten-Restarts und unterstützte native Daten-Upgrades bleiben erhalten. Pakete müssen Rekonstruktion und Ablösung auf einem unabhängigen Ziel unterstützen. Diese Pflicht verbietet weder native Migration vorhandener Anwendungsdaten noch verlangt sie Kompatibilitätsupdates alter Deployment-Ressourcen, CRs oder Controller-Zustände. Produktgrenzen und begründete Paketeinschränkungen werden im unterstützten Profil benannt.

Dies sind Anforderungen, keine Zusicherung, daß jedes veröffentlichte Paket sie bereits erfüllt. Die Release-Nachweise benennen tatsächlich verfügbares Verhalten und verbleibende Lücken.

### Eigenständiger Betrieb

Jedes Paket muß über sein README und ausdrücklich verlinkte öffentliche Anleitungen ein vollständiges Verfahren für eigenständigen Betrieb bereitstellen. Mit den dokumentierten Zielvoraussetzungen und den vom Betreiber gelieferten Eingaben muß dieses Verfahren Installation, Betrieb, Backup, Rekonstruktion und Replacement-Upgrades ermöglichen, ohne firmenspezifische Onboarding- oder Orchestrierungswerkzeuge, ohne Installationsrepo und ohne andere Bartl-Pakete, soweit kompatible externe Dienste die erklärten Abhängigkeiten erfüllen. Es muß beschaffbare unveränderliche Release-Artefakte und, soweit Backup unterstützt wird, die Bereitstellung eines kompatiblen externen Backup-Repository samt Credentials und Schlüsseln benennen. Anwendungsinterne Initialisierung, Restore und Migration bleiben automatisch.

### Wie die Anwendung startet

Du installierst oder startest die Anwendung. Sie stellt selbst fest, was zu tun ist:

- Sind ihre Daten bereits vorhanden, verwendet sie diese.
- Andernfalls stellt sie die neueste Sicherung wieder her.
- Ist kein Backup-Speicher konfiguriert oder gibt es noch keine Sicherung, startet sie mit den Ausgangsdaten der Anwendung.
- Ist die Software neuer als die Daten, führt sie die notwendige unterstützte Aktualisierung durch.

Du mußt diese internen Schritte weder auswählen noch von Hand ausführen. Du lieferst Release und Installationskonfiguration, keine Initialisierungsfreigabe, keinen Recovery-Modus und keinen zweiten Befehl zur Freigabe erfolgreicher Rekonstruktion.

Bei einem Replacement-Upgrade stellt die Zielinstallation das Backup wieder her und führt danach denselben nativen Start und dasselbe Daten-Upgrade aus wie bei bereits vorhandenen Daten. Rekonstruktion ist kein gesonderter Upgrade-Mechanismus. Der Operator wählt das Zielrelease, nicht einzelne Migrationsschritte. Das Paket muß unterstützte Quellversionen von Backup und Daten benennen, notwendige native Zwischenversionen automatisch ausführen und deren unveränderliche Artefakte unabhängig verfügbar machen. Bei der Ablösung bleiben fehlgeschlagene Zwischenschritte von der Quelle isoliert und dürfen kein unvollständiges Ziel zugänglich machen. Zielwahl und Umschaltung bleiben Betriebsentscheidungen; für die Umschaltung gelten die Aktivierungsanforderungen weiter unten.

### Startentscheidung

```text
local = observe_local_state()
if not local.exists:
    backup = observe_backup()
    if backup.exists:
        restore(backup)
native_start()
await_native_success()
serving()
```

`observe_local_state()` unterscheidet vorhandenen eigenen Zustand von bestätigter Abwesenheit. Fehlgeschlagene Beobachtung blockiert den davon abhängigen Start oder Übergang; sie erlaubt niemals Initialisierung. Die Beobachtung liefert die Fakten zur Auswahl des Verfahrens, kein vollständiges Schema-Zertifikat.

Nur fehlender lokaler Zustand erfordert `observe_backup()`. Die Funktion liefert das neueste vollständige, geprüfte Backup für diesen Kunden und diese Anwendung. Sie meldet Abwesenheit, wenn kein Speicher konfiguriert ist oder eine erfolgreiche Abfrage kein Backup findet. Abfrage- und Integritätsfehler stoppen die Ausführung. Vorhandener Zustand benötigt keinen Backup-Zugriff.

`restore()` nutzt das unterstützte native Verfahren; unvollständige Rekonstruktion darf nicht zum nutzbaren Ziel werden. `native_start()` führt bei Bedarf native Initialisierung oder unterstützte Migration für das gewählte Release aus, unabhängig davon, ob die Daten bereits vorhanden waren oder gerade wiederhergestellt wurden. Nicht unterstützte Übergänge und Downgrades dürfen Zustand nicht destruktiv verändern. Native Schutzmechanismen nutzen und nur nachgewiesene Lücken ergänzen.

`await_native_success()` prüft das native Übergangsergebnis und normale Readiness. Die Anwendung darf intern laufen, während gewöhnlicher Zugriff gesperrt bleibt. `serving()` öffnet ihn nach Erfolg. Dieser interne Abschluß ändert weder Produktionsrouting noch Produktionsautorität. Der Operator aktiviert das Ziel durch das Serviceverfahren, ohne zweiten technischen Restore-Freigabebefehl. Ein gewöhnlicher Komponenten-Restart bleibt nativer Start, kein Recovery-Workflow und keine privilegierte Abnahme.

Fehlgeschlagene Initialisierung, Rekonstruktion oder Migration bleibt über Neustarts sichtbar gestoppt. Das fehlgeschlagene Ziel darf nur ersetzt und die gewöhnliche Installation wiederholt werden, wenn unabhängig erhaltene Eingaben den erforderlichen Zustand innerhalb der akzeptierten Datenverlustgrenze wiederherstellen können. Automatische Reparatur, Wiederholung oder Rekonstruktion unklaren Fortschritts ist nicht erforderlich.

### Verantwortung der Anwendung

Das Inventar erfaßt alle eigenen veränderlichen Daten und Metadaten, ihre Konsistenzbeziehungen und die für Betrieb und Recovery nötigen externen Abhängigkeiten. Die Nutzung eines gemeinsamen Dienstes erlaubt nicht dessen Rücksetzung. Eine zustandslose Anwendung deklariert ein leeres Persistenzinventar, statt Sicherungsarbeit zu erfinden.

Die Anwendung oder ihr gepflegtes Betriebspaket verantwortet konsistente Erfassung, Rekonstruktion, Migration und anwendungsbezogene Prüfung. Automatisiert werden die nativen Verfahren eines fachkundigen Administrators. Jeder eigene Mechanismus muß die Administratorhandlung benennen, die er automatisiert, oder die nachgewiesene native Lücke, die er schließt.

Jeder zustandsverändernde Schritt erhält einen Verantwortlichen; konkurrierende Ausführung wird ausgeschlossen. Weitere Repliken treten über native State-Sharing- oder Replikationsverfahren bei. Sie initialisieren oder rekonstruieren gemeinsamen Zustand nicht unabhängig. Komponenten dürfen über Entrypoint oder ausdrückliches Protokoll zusammenarbeiten. Fertigmeldungen müssen aber aktuelle Installation und Operation identifizieren. Neustart, wartende Arbeit und Abschluß dürfen einen bewußten Stop nicht übergehen oder Zugriff durch veraltete Ergebnisse freigeben.

Runtime-Absicht hat einen dauerhaften Verantwortlichen, getrennt von Release und statischer Konfiguration. Defaults initialisieren nur eine neue Instanz. Konfigurationsänderungen derselben Installation und Neustarts von Koordinator oder Komponenten dürfen weder einen bewußten Stop noch gewählte Replikazahlen zurücksetzen. Der Neustart einer Komponente bleibt nativ, verlangt keinen Neustart ihrer Begleitkomponenten und weckt keine gestoppte Anwendung. Ein Ersatz erhält neue Zielabsicht wie unten beschrieben; daraus folgt keine In-place-Kompatibilitätszusage für Paketressourcen.

Gewöhnlicher Stop, Start, Status und unterstützter Komponenten-Restart dürfen weder erneute Paketbeschaffung noch Rekonstruktion der Installationseingaben verlangen. Ein Stop der gesamten Anwendung erhält persistente Daten und Konfiguration. Die Lifecycle-Steuerung bleibt für einen späteren Start erreichbar.

Ein Stop der gesamten Anwendung muß eigene Hintergrundarbeit sicher abschließen oder beenden und alle dedizierten Komponenten einschließlich eigener Datenbank stoppen. Externe oder gemeinsam genutzte Datenbanken bleiben außerhalb dieser Grenze. Der Anwendungsstop hat Vorrang vor sämtlichen Replikazahlen. Wird dagegen bei eingeschalteter Anwendung nur ihre ausliefernde Komponente auf null reduziert, bleibt die dedizierte Datenbank verfügbar. Ein angeforderter Stop ist erst abgeschlossen, wenn eigene Arbeit und Komponenten tatsächlich gestoppt sind.

Zulassung, laufender Betrieb und Entzug der Betriebsberechtigung sind verschiedene Entscheidungen. Fehlende Beobachtung allein entzieht einer laufenden Anwendung nicht ihre Berechtigung. Jedes Paket erklärt sein Betriebs- und Stop-Verhalten bei nicht verfügbarer Beobachtung einschließlich der Verfügbarkeits- und Sicherheitsgrenzen. Eine unbestätigte Stop-Anforderung beweist kein Ausführungsende. Fortlaufende Schema-Überwachung ist nicht erforderlich.

Fehler werden an der Grenze des betroffenen Vorgangs gemeldet. Ein fehlgeschlagener Capture ist kein nutzbarer Wiederherstellungspunkt. Scheitert nur die Veröffentlichung eines vollständigen konsistenten Capture, wird das Backup als fehlgeschlagen gemeldet und der Capture für einen erneuten Versuch geschützt. Keiner dieser Fehler allein beweist einen beschädigten Quellzustand. Eine ansonsten gesunde Anwendung darf den Betrieb nur wieder aufnehmen, wenn Zustand und aktuelle Betriebsberechtigung es erlauben; ein bewußter Stop wird niemals übergangen.

Backup- oder Steuerungsfehler sind von unvollständigen Änderungen der Anwendungsdaten zu unterscheiden. Eine verlorene Rückmeldung allein entwertet keine intakten Anwendungsdaten und verlangt keine Rekonstruktion. Vorhandener nativer Zustand und eindeutig zugeordnete Abschlußbelege bestimmen das Ergebnis; eine spätere ausdrückliche Operatorhandlung darf dieses festgestellte Ergebnis nutzen, ohne einen bewußten Stop automatisch aufzuheben. Unklarer Anwendungszustand, ungeklärte Ausführung oder Berechtigung blockieren weiterhin den davon abhängigen Wiederanlauf. Daraus folgt keine Pflicht zur automatischen Reparatur oder Wiederholung unklarer Initialisierung, Rekonstruktion oder Migration.

### Recovery-Artefakt und Speichergrenze

Ein Recovery-Punkt ist ein eindeutig identifizierter, vollständiger, konsistenter und prüfbarer Satz. Er enthält den erforderlichen veränderlichen Zustand, Inventar, Zustandsformat, Release-Kompatibilität und Integritätsinformationen. Datenbank- und Dateiexporte sind Bestandteile, keine getrennten Punkte, die ein Administrator später zusammenpassen muß. Erforderliche Anwendungsidentität bleibt erhalten; jede Recovery-Abhängigkeit wird benannt.

Das kompatible unveränderliche Release bleibt gesondert identifiziert und unabhängig verfügbar. Zielkonfiguration wird getrennt geliefert. Entschlüsselungsschlüssel müssen unabhängig nutzbar sein, nicht nur innerhalb des verschlüsselten Artefakts. Rekonstruktion muß ohne ursprüngliche Installation oder Provider funktionieren.

Native Formate verwenden. Weder Full-State-Blob, Objectstore noch universelles Archivformat sind vorgeschrieben. Ein benötigter Backup-Client darf Teil des Pakets sein. Erst vollständige geprüfte Veröffentlichung macht einen Punkt verwendbar. Unterbrochene Uploads und fehlende Bestandteile dürfen nicht als nutzbar erscheinen. Integritätsprüfungen allein belegen weder Capture-Konsistenz und Aktualität noch Unterbrechungssicherheit oder ausschließliche Schreibautorität.

Das Backup-System speichert, schützt, erhält und liefert erfaßte Daten. Es muß weder Anwendungsschema noch Migration verstehen. Erforderlich sind:

- dauerhafter, integritätsprüfbarer Speicher und mehrere eindeutig wählbare Punkte;
- verläßliche Retention, kontrolliertes Löschen und Schutz vor Löschen oder Überschreiben durch kompromittierte Produktionszugänge;
- Unabhängigkeit von der relevanten Ausfall- und Administrationsdomäne der Produktion;
- Verschlüsselung, unabhängige Schlüssel und Wiederherstellung ohne Quellinstallation;
- automatisierbare Schnittstellen, erkennbare unvollständige Backups und Fehler sowie vollständige Übergabe an einen Nachfolgebetreiber.

Ein externer Pfad oder Objectstore kann diese Grenze erfüllen, wenn Unabhängigkeit, Zugang, Verschlüsselung, Retention und regulatorische Bedingungen genügen. Versionierung reicht nicht, wenn Produktionszugänge sämtliche Versionen löschen können. Ein Speicherlabel belegt keine Compliance. Aus diesen Anforderungen folgt weder ein anwendungsbewußter Backup-Server noch eine Workflow-Plattform.

### Unterstützte Konfiguration und Katalog-Nachweise

Mit einer begründeten Konfiguration beginnen. Unterstützte Releases und Übergänge, Persistenz, Zielanforderungen, abgedeckte Ausfälle und Betriebsgrenzen festhalten. Das gelieferte Paket wird mit exakten Artefakten, beobachteten Ergebnissen und Grenzen qualifiziert:

| Fall | Erforderlicher Nachweis |
| --- | --- |
| Eigenständiges Betriebsverfahren | Die Qualifikation muß das README-Verfahren für Installation, Betrieb, Backup, Rekonstruktion und unterstützte Upgrades mit den exakten veröffentlichten Artefakten erproben, während firmenspezifische Repos und Werkzeuge nicht verfügbar sind. Unterstützt ein Paket externes Backup, muß die Prüfung ein vom Betreiber bereitgestelltes kompatibles Repository und unabhängig aufbewahrte Credentials und Schlüssel verwenden. |
| Erstinitialisierung | Nutzbare Vanilla-Installation auf leerem eigenen Zustand, sowohl ohne konfigurierten Speicher als auch mit einem Speicher ohne Backup. |
| Normaler Neustart | Zustand und Identität bleiben ohne Backup-Zugriff, erneute Initialisierung oder unnötigen Restore erhalten. |
| Dauerhafte Runtime-Absicht | Ein bewußter Anwendungsstop und gewählte Replikazahlen überstehen Konfigurationsänderungen derselben Installation und Koordinator-Neustarts. Der Anwendungsstop hat Vorrang vor Komponentenzahlen und stoppt eigene Datenbank und Hintergrundarbeit sicher, nicht jedoch externe oder gemeinsame Dienste. Null Repliken nur der ausliefernden Komponente lassen die dedizierte Datenbank bei eingeschalteter Anwendung verfügbar. Unabhängige native Komponenten-Restarts verlangen weder gemeinsame Neustarts noch wecken sie eine gestoppte Anwendung. Ein Ersatz verwendet ausdrücklich gewählte Zielabsicht statt kopiertem Quellzustand. |
| Restore ohne Quelle | Mit dem Paket einen Punkt erzeugen, auf leerem Ziel ohne Quelle oder zweiten technischen Freigabebefehl wiederherstellen, Daten, Identität und Nutzbarkeit prüfen, neue Arbeit ausführen und einen weiteren nutzbaren Recovery-Punkt erzeugen. |
| Unterstützter Versionswechsel | Jede unterstützte Quelldatenversion durchläuft denselben nativen Start und dasselbe Daten-Upgrade, ob der Zustand bereits vorhanden oder wiederhergestellt ist. Replacement erprobt quellenunabhängige Rekonstruktion einschließlich automatisch ausgeführter notwendiger Zwischenversionen. Ihre exakten Artefakte sind verfügbar; fehlgeschlagene Replacement-Schritte dürfen weder die Quelle verändern noch ein unvollständiges Ziel zugänglich machen. Unzulässige Übergänge und Downgrades werden ohne destruktiven Ersatzpfad abgewiesen. |
| Fehlgeschlagener Übergang und Wiederholung | Fehlgeschlagene Initialisierung, Rekonstruktion oder Migration bleibt über Neustarts sichtbar gestoppt; gewöhnliche Wiederholung auf unabhängigem Ziel gelingt innerhalb der akzeptierten Datenverlustgrenze. Konkurrierende Ausführung, veraltete Fertigmeldungen und Arbeit gegen Stop-Absicht sind ausgeschlossen. |
| Beobachtungs- und Verfahrensfehler | Fehlgeschlagene Beobachtung, Abfrage des konfigurierten Speichers, beschädigte Backups und native Fehler führen nicht zur Initialisierung. Backup- und Steuerungsfehler werden von beschädigtem Anwendungszustand unterschieden; eine verlorene Rückmeldung mit eindeutig festgestelltem Ergebnis erzwingt keine Rekonstruktion einer intakten Quelle. Stop-Absicht und ungeklärter Zustand beziehungsweise Berechtigung bleiben respektiert. Laufender Betrieb folgt der erklärten Beobachtungsausfallregel. |
| Fremder Zustand | Anwendungsfehler setzen gemeinsamen oder fremden Zustand nicht zurück. |
| Fachliche Abnahme | Vereinbarte Nutzbarkeit wird nach jedem unterstützten Übergang geprüft; erfolgreicher Container oder Job allein reicht nicht. |

Diese Fälle schreiben keinen universellen Test-Runner vor. Implementierungen werden dort wiederverwendet, wo Verantwortlichkeiten tatsächlich übereinstimmen. Ein einzelner bestandener Fall qualifiziert nicht den gesamten Vertrag. Die Nachweise benennen, welche der folgenden Service-Recovery-Bedingungen erprobt wurden.

## Service-Recovery und Aktivierung

Anwendungsrekonstruktion braucht eine nutzbare Umgebung, Zugangswege und durchgesetzte Produktionsautorität. Der Betreiber liefert diese über Infrastruktur- und Abhängigkeitsschnittstellen; das Paket liefert seine anwendungsspezifischen Verfahren und Kontrollen.

### Eingaben und Autorisierung

Installation, exakte Releases und wirksame Konfiguration, vollständigen geprüften Recovery-Punkt oder autorisierte Auswahlregel, geschützte Credentials und Schlüssel sowie Zielprofil identifizieren. Zulässige Unterbrechung, Datenverlust und Behandlung der alten Schreibautorität festhalten. Ein geändertes Ziel oder Risiko außerhalb dieser Autorisierung verlangt eine neue Entscheidung. Entscheidungszeit zählt zur gesamten Unterbrechung.

Ein Ersatzziel erhält ausdrücklich gewählte neue Runtime-Absicht, statt Stop oder Replikazahlen der Quelle blind zu übernehmen. Installation und Rekonstruktion müssen ohne Ermittlung, Kontakt oder Stillsetzung eines Vorgängers funktionieren. Quellstillsetzung, Produktionsaktivierung und endgültige Entfernung verantwortet der Operator über gesondert dokumentierte Schnittstellen. Vorbereitung oder Start des Ziels führt diese Schritte weder aus noch autorisiert es sie.

### Ziel- und Providergrenze

Der Zielvertrag benennt Runtime und Versionen, Rechenleistung und temporäre Rekonstruktionskapazität, Persistenzsemantik, Erreichbarkeit, Serviceendpunkte und Abhängigkeiten. Providerspezifische Bereitstellung stellt diese Fähigkeiten her, ohne die Anwendungs-Recovery zu ändern. Die Umgebung darf neu oder vorhanden sein. Zugang, Autorisierung und Kapazität müssen aber innerhalb des Recovery-Ziels tatsächlich nutzbar sein.

### Ausführung und Ergebnis

Recovery-Verfahren und etwaiger Koordinator, Bootstrap, Artefakte, Zustand, Credentials und Schlüssel müssen den ausgeschlossenen Quellausfall beziehungsweise Administrationsbereich überstehen. Die Ausführung darf nicht nur in der Umgebung verfügbar sein, die sie rekonstruieren soll. Normaler Service darf nicht von ihrer dauerhaften Verfügbarkeit abhängen.

Beim geplanten Wechsel prüft der Operator Eingaben und Zielfähigkeiten und schließt den produktiven Zugriff. Das Paket bringt die Anwendungsarbeit zur Ruhe und erstellt und prüft den finalen konsistenten Backup. Writer bleiben während des Capture geschlossen; danach bleibt die Quelle gewöhnlich gestoppt. Zwischen Capture und Stop dürfen Writer nicht kurzzeitig wieder anlaufen. Der Operator installiert das unabhängige Ziel, prüft die Nutzbarkeit, aktiviert den Produktionszugriff und entfernt erst danach die alte Installation gemäß Aufbewahrungsentscheidung. Datenbank und andere native Sicherungsvoraussetzungen bleiben bis zum Abschluß des Capture verfügbar. Neue Arbeit und ein weiterer nutzbarer Backup bestätigen den fortgesetzten Zielbetrieb.

Gewöhnlicher dauerhafter Stop und ausdrücklicher Start sind die bevorzugten Kontrollen, nicht eine irreversible Quellsperre oder ein gesondertes Cancellation-Protokoll. Wird der Wechsel vor produktiver Zielarbeit oder produktiven Zielwirkungen abgebrochen, kann der Operator den Stop des Ziels bestätigen und die intakte Quelle ausdrücklich wieder starten. Zusätzliche Lifecycle-Mechanik verlangt vor der Implementierung eine konkrete native Lücke und die Klärung ihrer betrieblichen Folgen; sie folgt nicht allein aus der Pflicht zur sicheren Ablösung.

Bei Quellverlust nutzt der Operator unabhängig erhaltene Eingaben und den gewählten geprüften Punkt, stellt die Umgebung her, rekonstruiert und migriert in Abhängigkeitsreihenfolge, prüft die Anwendungen und setzt die Übertragung der Schreibautorität ohne die unerreichbare Quelle durch, bevor er Zugang aktiviert. Erfolg bedeutet, daß Nutzer mit erforderlichen Daten und Abhängigkeiten innerhalb der genehmigten Grenzen arbeiten können. Tatsächliche Recovery-Zeit, gewählten Punkt, Abnahmeergebnisse und aktive Ressourcenidentitäten festhalten. Menschliche Ausführung schwächt keine der folgenden Autoritäts- oder Nachweispflichten.

### Serviceautorität und Promotion

Promotion stellt genau eine maßgebliche Produktionsgeneration her. Der Vorgänger darf keine Produktionsarbeit mehr annehmen oder unzulässige Wirkungen über aktive Abhängigkeiten auslösen. Er darf mit isoliertem Zustand weiterlaufen, sofern er Produktion nicht beeinflussen und ohne ausdrücklichen Abgleich nicht wieder maßgeblich werden kann. Abschalten der alten Maschine ist ein möglicher Mechanismus, keine allgemeine Pflicht.

Für das erklärte Fehlermodell benennt die Integration:

- sämtliche Schreibpfade einschließlich Direktzugang, bestehender Verbindungen, Worker, Scheduler und Mirrors;
- externe Wirkungen, Systeme und Credentials sowie den Entzug alter Berechtigung an jeder Grenze;
- Durchsetzung bei erreichbarer Quelle und, soweit Quellverlust abgedeckt ist, ohne Mitwirkung ihres Providers;
- Schutz vor erneuter Übernahme durch einen zurückkehrenden Vorgänger;
- Feststellung der aktiven Generation nach unterbrochener Promotion oder verlorener Aktivierungsbestätigung, bevor weiter gehandelt wird.

Die Anwendung kennt ihre Writer, Wirkungen und Kontrollen. Infrastruktur und Abhängigkeitsintegrationen setzen durch, was sie nicht selbst durchsetzen kann. DNS-Wechsel, Workflow-Lock, Autoritätsdatensatz und abgelaufene Lease reichen nicht, wenn relevante Zugangswege und Ressourcen die Entscheidung nicht durchsetzen.

Geplante Ablösung kann bestätigten Stop und Drain der Quelle sowie Verhinderung ihres unbeabsichtigten Neustarts nutzen. Providerverlust benötigt unabhängig vorbereitete Durchsetzung. Unerreichbarkeit ist keine Stillsetzung. Kann Berechtigung nicht ohne Quelle entzogen werden, stoppt die Aktivierung mit Benennung der fehlenden Fähigkeit. Sichere Verweigerung ist keine erfolgreiche Providerverlust-Recovery.

Ein isolierter Kandidat darf vorbereitet werden, während die Quelle läuft. Vor Produktionsaktivierung müssen spätere Writes durch abschließenden Capture und Rekonstruktion mit erneuter Prüfung oder einen unterstützten Aufholpfad innerhalb der autorisierten Datenverlustgrenze berücksichtigt werden. Ein älterer Punkt akzeptiert nur den erlaubten Verlust zwischenzeitlicher Arbeit, keinen Split-Brain oder stillen Merge aufgegebenen Zustands. Könnte der Ersatz bereits Writes oder Wirkungen erzeugt haben, darf der Vorgänger nicht automatisch reaktiviert werden.

Nachweise umfassen veraltete Zugänge, Hintergrundwirkungen, unterbrochene Aktivierung und Rückkehr des Vorgängers innerhalb des behaupteten Fehlermodells. Sie identifizieren aktive Generation und beobachtete Durchsetzung. Kein universelles Lease-Protokoll, Watchdog oder Fencing-Produkt ist vorgeschrieben.
