<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Bartl: handlungsfähig bleiben

Wie sähe IT-Betrieb aus, wenn wir Resilienz und Souveränität ernst nähmen?

1. **Wir brauchen die Leistung, nicht ihren heutigen Aufbau.**  
   Sicher, verläßlich und wirtschaftlich. Auch wenn etwas ausfällt oder nicht mehr benutzt werden darf oder soll.

2. **Wir ändern unsere Systeme ständig. Wiederherstellung behandeln wir dagegen als Ausnahme.**  
   Ausgerechnet der Weg, auf den wir unter den schwierigsten Bedingungen angewiesen sind, wird im Alltag am wenigsten benutzt.

3. **Dabei stellen Installation, Update und Wiederherstellung weitgehend dieselbe technische Arbeit dar:** Das Zusammenbringen von Anwendung, Konfiguration, Daten und Erreichbarkeit. Maschinenbedienbare Schnittstellen ermöglichen, Anwendung, Infrastruktur und Betriebsverfahren gemeinsam als Code zu entwickeln. Damit wenden wir Software Engineering auf den Betrieb an: versionieren, prüfen und verbessern, statt dieselbe Spezialarbeit immer wieder von Hand auszuführen. **Das ausführbare Betriebswissen wird Teil der gelieferten Lösung.** Der Gewinn ist nicht bloß Geschwindigkeit, sondern verläßlichere Qualität bei wiederholter Ausführung.

4. **Warum die bestehende Installation verändern, wenn wir die nächste Version durch Wiederaufbau herstellen können?**  
   Wir bauen aus einer Sicherung einen Ersatz auf, aktualisieren und prüfen ihn, bevor er übernimmt. Der Wiederherstellungsweg liefert damit die nächste produktive Version. Wir benutzen ihn für notwendige Arbeit, statt ihn nur für den Notfall vorzuhalten. Die gemeinsame Implementierung verbindet laufende Verbesserung mit regelmäßiger Bewährung.

5. **Warum muß dieser Ersatz beim bisherigen Provider entstehen?**  
   Kann er anderswo entstehen und können die Nutzer dort tatsächlich weiterarbeiten, haben wir zugleich einen nutzbaren Ausgang. Dafür müssen auch Daten, Schlüssel, Infrastruktur und benötigte Dienste unabhängig verfügbar sein; Menschen brauchen Zugänge, Befugnisse und Mittel. Müssen diese Voraussetzungen jedesmal erst durch Spezialisten zusammengetragen werden, haben wir die Handarbeit nur verschoben.

   **Jemand muß das vollständige Zusammenwirken verantworten.** Der Weg muß unter den beanspruchten Bedingungen bis zur nutzbaren Leistung ausgeführt, gegen vereinbarte Zeit-, Datenverlust- und Schutzgrenzen geprüft und im Betrieb erhalten werden. Dann können wir weiterarbeiten, wenn der bisherige Anbieter ausfällt, und seine Bedingungen zurückweisen, wenn er noch funktioniert. Entscheidend ist, die betreffende Abhängigkeit tatsächlich zu überwinden; gegen eine Herstellerbindung kann auch andere Software nötig sein.

6. **Gemeinsam nutzen müssen wir die Verfahren, nicht zwingend die Installation.**  
   Dieselben gepflegten Verfahren können getrennte Kundenumgebungen betreiben. Dadurch können unabhängige Änderungen, Wiederherstellungen und Umzüge wirtschaftlicher werden; wirksame Trennung kann die Fehlerausbreitung begrenzen. Automation spart also nicht nur Handgriffe, sondern verändert, welche Betriebsmodelle tragbar sind. **Ob sich die Gestaltung lohnt, entscheidet ihr Nutzen gegenüber den Gesamtkosten**, einschließlich Ressourcen, Entwicklung, Koordination und dauerhafter Pflege der Automation selbst.

Bartl ist eine Betriebsphilosophie, keine bestimmte Runtime und keine Behauptung, daß diese Praktiken neu seien. Resilienz und Souveränität ernst zu nehmen bedeutet nicht, jede Abhängigkeit zu beseitigen oder jeden denkbaren Ausfall zu überstehen. Es bedeutet festzulegen, was wir bewältigen müssen, die nötigen Vorkehrungen zu treffen, ihre Wirksamkeit nachzuweisen und ehrlich mit den verbleibenden Abhängigkeiten umzugehen.

## Mögliche Wirkungen und ihre Voraussetzungen

Multiplied Single Tenancy ist nur eine mögliche Konsequenz. Entscheidend ist jeweils, wodurch die Wirkung entsteht.

| Möglicher Impact | Zusammenhang |
| --- | --- |
| **Verläßlichere Durchführung** | Geprüfte Verfahren ersetzen wiederholte manuelle Zusammensetzung. Qualität entsteht stärker in der gemeinsam gepflegten Implementierung und hängt weniger von der einzelnen Durchführung ab. |
| **Weniger getrennte Pflegearbeit** | Gemeinsame technische Arbeit wird gemeinsam implementiert. Korrekturen müssen nicht unabhängig in Installations-, Update- und Restore-Verfahren nachgezogen werden. |
| **Weniger Risiko bei Änderungen** | Ein Ersatz kann aufgebaut und geprüft werden, bevor er übernimmt. Fehler während seiner Vorbereitung müssen die laufende Installation nicht beschädigen. Zustandsübernahme und Umschaltung bleiben eigene Risiken. |
| **Belastbarere Wiederherstellung** | Der Rekonstruktionsweg wird tatsächlich benutzt. Probleme werden bei geplanter Arbeit sichtbar, statt ausschließlich im Notfall. Das belegt noch nicht sämtliche Ausfallszenarien oder Wiederanlaufzeiten. |
| **Weniger Personenabhängigkeit, leichtere Übergabe** | Wiederkehrendes Anwendungswissen steckt in ausführbaren Verfahren. Ein Nachfolger muß weniger interne Schritte rekonstruieren. Verfügbare Artefakte, Zugänge und verständliche Bedienwege bleiben Voraussetzung. |
| **Mehr Installationen ohne entsprechend mehr Einzelarbeit** | Dieselben Verfahren lassen sich wiederverwenden. Wachstum muß nicht im selben Maß zusätzliche technische Handarbeit erzeugen. Sonderkonfigurationen und die Pflege der gemeinsamen Automation können diesen Vorteil wieder aufzehren. |
| **Mehr Freiheit bei Änderungen und Verhandlungen** | Ein tatsächlich nutzbarer Wechselweg macht neue Betriebsorte erreichbar und untragbare Bedingungen ablehnbar. Das verbessert die Handlungsposition, garantiert aber weder günstigere Preise noch bessere Angebote. |
| **Bessere Nachvollziehbarkeit** | Versionierter Code und Konfiguration machen Änderungen vergleichbar, prüfbar und reproduzierbarer. Das unterstützt Übergabe und Audits, ersetzt aber keinen Compliance-Nachweis. |

## Beiträge, Betriebsentscheidungen und Grenzen

### Was muß die Anwendung leisten?

Die Infrastruktur kann nicht ableiten, welche Anwendungsdaten zusammengehören oder wie eine Softwareversion sie verändert. Die Anwendung muß deshalb ihren vollständigen Zustand kennen, ihn konsistent sichern und rekonstruieren können und wissen, welche Migrationen sie unterstützt. Sie muß unterscheiden, was erhalten bleiben muß und was neu aufgebaut oder verworfen werden kann, und das Ergebnis prüfen. Dieses Wissen gehört in ausführbare Verfahren, nicht in Anweisungen, die bei jeder Installation neu ausgelegt werden müssen.

Ein Wiederherstellungspunkt enthält den vollständigen, konsistenten Anwendungszustand samt Inventar, Kompatibilitätsinformationen und Integritätsprüfungen. Seine Bestandteile bilden einen ausdrücklich identifizierten Satz und werden gemeinsam wiederhergestellt. Der Betreiber darf nicht getrennte Datenbank- und Dateisicherungen einander zuordnen müssen. Native Formate bleiben erhalten. Zusätzliche Verpackung braucht einen konkreten Nutzen, nicht nur weniger Dateien. Das unveränderliche Release und die zielspezifische Konfiguration bleiben getrennt. Erforderliche Anwendungsidentität muß die Wiederherstellung überstehen.

Die Anwendung legt außerdem fest, was ihre Umgebung bereitstellen muß. Dazu gehören Runtime, Storage-Semantik, Konnektivität und Abhängigkeiten. Ihr Wiederherstellungsmechanismus sollte diesen Vertrag nutzen, statt von der Implementierung eines bestimmten Providers abzuhängen.

### Was muß die Infrastruktur leisten?

Diese Verfahren brauchen eine Umgebung, in der sie laufen können. Die Infrastruktur muß die von der Anwendung geforderten Fähigkeiten über unterstützte Maschinenschnittstellen bereitstellen. Providerspezifische Bereitstellung schafft die Zielumgebung, ohne das Rekonstruktionsverfahren der Anwendung zu verändern. Jede Umgebung, die den Vertrag erfüllt, kann ein Ziel sein. Zugangsdaten, Kapazität, Zugriff und Bereitstellung müssen jedoch innerhalb der erforderlichen Zeit tatsächlich nutzbar sein.

Storage bewahrt das Wiederherstellungsartefakt auf und liefert es zurück. Er muß die Anwendung nicht verstehen. Ein unabhängiger Pfad oder Object Store kann genügen, wenn Zugriff, Dauerhaftigkeit, Schutz gegen Überschreiben und Löschen sowie regulatorische Anforderungen erfüllt sind. Schlüssel müssen verfügbar bleiben. Eine Prüfsumme kann nicht belegen, daß die Anwendung einen konsistenten Zustand gesichert hat.

Bei der Wiederherstellung nach Providerverlust müssen sowohl die Eingaben als auch der Ausführungspfad den behaupteten Ausfall überstehen. Ein Backup, das nur der verlorene Provider entschlüsseln kann, oder ein Recovery-Runner, der nur im verlorenen Cluster verfügbar ist, erfüllt diese Bedingung nicht. Die Abhängigkeit in einen zentralen Steuerungsdienst zu verlagern beseitigt sie nicht. Auch der normale Service darf nicht von der ständigen Verfügbarkeit dieses Koordinators abhängen.

Self-Healing ist nicht dasselbe wie Hochverfügbarkeit. Ein einzelner Node kann ausgefallene Workloads neu starten, aber nicht sein eigenes Verschwinden überstehen. Die erforderliche Verfügbarkeit bestimmt die Redundanz. Weder Updates durch Ersatzinstallationen noch providerunabhängige Rekonstruktion erfordern grundsätzlich ein HA-Deployment.

### Was muß die Organisation leisten?

Funktionierende Anwendungsverfahren und verfügbare Infrastruktur entscheiden nicht darüber, welcher Service gebraucht wird oder wer ihn verändern darf. Jemand muß für den vollständigen Service verantwortlich bleiben. Dazu gehören Anwendung, Infrastruktur, Benutzerzugang und Abhängigkeiten einschließlich der Beiträge Dritter. Die Organisation legt die erforderliche Funktionalität sowie Grenzen für Schutz, Unterbrechung, Datenverlust und Kosten fest und stellt die dafür nötigen Befugnisse und Mittel bereit. Genehmigung und Beschaffung gehören zur Einsatzbereitschaft des Ziels. Was während der zulässigen Unterbrechung nicht beschafft werden kann, muß vorher vorbereitet sein.

Menschen entscheiden, was wann und mit welchem Risiko geschehen soll. Jede bartlisierte Anwendung führt ihre unterstützten internen Verfahren ohne manuelle technische Eingriffe aus, prüft das Ergebnis und meldet Erfolg oder hält sicher an. Ein Installationsadministrator darf die Kundeninstallation betreiben und pflegen, indem er dokumentierte Befehle mit ihrer versionierten Kundenkonfiguration kopiert und ausführt und die dokumentierten Ergebnisse prüft. Er darf keine fehlenden Anwendungsverfahren erfinden oder die internen Schritte für Initialisierung, Restore oder Migration von Hand zusammensetzen müssen.

Die Arbeit dieses Administrators über die vollständige Kundeninstallation hinweg durch einen Installation Controller zu automatisieren ist das langfristige Ziel, keine Voraussetzung für das heutige, von Menschen betriebene Modell. Ob dieser Controller als Kubernetes Operator oder anders implementiert wird, bleibt offen. Automatische Entscheidungen über Störungen sind eine getrennte Wahl. Menschliche Entscheidungs- und Ausführungszeit zählt weiterhin zur Unterbrechung.

Wo die Arbeit dieselbe ist, werden dieselbe Logik und geprüfte Artefakte verwendet. Eine Korrektur gehört in diese gemeinsame Implementierung, damit der nächste Administrator sie nicht erneut entdecken muß. Ausnahmen können Urteilsvermögen erfordern. Gewöhnliche Fälle, die wiederholt als Ausnahmen bezeichnet werden, weisen auf unfertiges Engineering hin.

Wir müssen nicht alles selbst betreiben, aber beurteilen und ersetzen können, was wir einkaufen. Ein Nachfolger muß die Umgebung ohne Abhängigkeit von der zentralen Maschinerie des bisherigen Dienstleisters betreiben können. Der Austausch eines Dienstleisters beseitigt nicht zwangsläufig eine Abhängigkeit vom Softwarehersteller. Die Alternative muß die entscheidende Abhängigkeit adressieren.

### Wie werden die Beiträge zu einem funktionierenden Service?

Die Grenzen oben teilen die Arbeit auf, nicht das Ergebnis. Wir müssen prüfen, ob die Beiträge zusammenpassen und die benötigte Leistung für die Menschen erbringen.

Ein vollständiger Service kann mehrere Anwendungen enthalten, ohne sie zu einer gemeinsamen Update- oder Restore-Einheit zu machen. Das Update einer Forge muß nicht den Dateidienst desselben Kunden rekonstruieren. Tatsächliche Zustandsabhängigkeiten bestimmen, was gemeinsam wiederhergestellt werden muß. Die vollständige Betriebsverantwortung umfaßt deren Integration und Übergabe.

Rekonstruktion allein genügt nicht. Benutzer brauchen weiterhin Zugang, Identität und funktionierende Abhängigkeiten. Die alte Installation kann außerdem noch Anfragen bedienen oder Hintergrundarbeit ausführen. Eine DNS-Änderung entzieht ihr nicht zwangsläufig ihre Befugnisse.

Die Aktivierung muß genau eine maßgebliche Produktionsgeneration hinterlassen. Die alte Kopie kann weiterlaufen, wenn sie wirksam isoliert ist, darf aber keine Produktionsarbeit annehmen oder unzulässige Auswirkungen über aktive Abhängigkeiten verursachen. Die Anwendung legt ihre schreibenden Komponenten und Auswirkungen offen. Die umgebende Infrastruktur setzt die betreffenden Grenzen durch. Eine unterbrochene Aktivierung darf nicht blind die alte Kopie neu starten.

Wenn die Aktivierung ohne Hilfe des Quellproviders nicht sicher erfolgen kann, unterstützt die Installation die behauptete Wiederherstellung nach dessen Verlust noch nicht. Sicher anzuhalten ist notwendig, aber kein Erfolg. Einen älteren Wiederherstellungspunkt zu akzeptieren erlaubt keinen fortgesetzten Split-Brain.

### Wie halten wir diese Fähigkeit nutzbar?

Softwareversionen, Abhängigkeiten, Zugangsdaten und die zuständigen Menschen ändern sich. Ein Verfahren, das einmal funktioniert hat, kann unbrauchbar werden, während der aktuelle Service noch läuft. Die Fähigkeit zu erhalten gehört deshalb in den gewöhnlichen Betrieb. Bei Änderungen am Service müssen wir die Verfahren mitpflegen, sie erproben und korrigieren, was nicht mehr funktioniert.

Updates durch Ersatzinstallationen sind eine gewählte Betriebsweise, keine zwingende Folge von Automation. Der aus einer Sicherung aufgebaute Kandidat braucht eigenen veränderlichen Zustand, kann aber bei ausreichender Kapazität auf derselben Maschine oder im selben Cluster laufen.

Das hat einen Preis. Zusätzliche Kapazität, Kopier- und Migrationszeit sowie die Koordination von Schreibzugriffen werden benötigt. Verändert sich die Produktion weiter, braucht der Kandidat einen abschließenden Restore mit erneuter Prüfung oder einen unterstützten Aufholpfad. Sobald er neue Schreibzugriffe annimmt, ist die alte Installation kein verlustfreier Rückweg mehr.

Updates durch Ersatzinstallationen sind dort sinnvoll, wo diese Kosten brauchbare Wiederherstellungsnachweise liefern. In-Place-Updates können ebenfalls unterstützt werden, prüfen aber keinen Restore. Dieser muß getrennt geübt werden. Ein Erfolg innerhalb desselben Providers belegt in keinem der beiden Fälle bereits Providerunabhängigkeit.

Eine Vorführung belegt, was unter ihren Bedingungen funktioniert hat, keine dauerhafte Fähigkeit. Verantwortung und Mittel müssen dafür zugeordnet sein, Verfahren, Abhängigkeiten und Nachweise aktuell zu halten. Der vollständige Service wird unter den behaupteten Ausfallbedingungen geübt, auch mit entzogenem Quellzugriff. Gemessen wird, wann Menschen wieder arbeiten können und welche Daten zurückgekehrt sind. Übergabe wird getestet, statt nur Dokumente zu übergeben.

### Lohnt sich die Pflege?

Fleet Management koordiniert die Wiederholung, bringt aber eigene Kosten und Risiken geteilter Steuerungsbefugnisse mit. Getrennte Kundeninstallationen sind eine Abwägung, keine universelle Topologievorgabe.

Wenn wir die zugesagte Fähigkeit nicht aufrechterhalten können, müssen wir das Serviceprofil ändern oder die Abhängigkeit ausdrücklich akzeptieren. Wir dürfen keine Fähigkeit versprechen, die nur existiert, wenn der richtige Spezialist eingreift. Der Maßstab ist, ob das vorgesehene Team innerhalb der vereinbarten Grenzen betreiben, ändern, wiederherstellen und aussteigen kann, nicht eine bevorzugte Technologie oder der Automatisierungsgrad.

Bartls Startmuster ist ein Implementierungsmechanismus. Vorhandener Zustand wird durch den normalen nativen Start verwendet. Fehlt Zustand, wird ein verfügbares Backup wiederhergestellt oder initialisiert. Der native Start führt unterstützte Migrationen aus. Fehlgeschlagene Beobachtung oder ein fehlgeschlagener nativer Übergang hält den betroffenen Start oder Übergang sichtbar an, statt Initialisierung oder automatische Reparatur zu erlauben. Die [detaillierten Verträge](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) unterscheiden Anwendungspflichten, Anforderungen an die Service-Recovery und das zusätzliche Ziel automatischer Ausführung. Implementierungen müssen die jeweils beanspruchte Fähigkeit weiterhin nachweisen.
