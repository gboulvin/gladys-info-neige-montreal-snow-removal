# Info-Neige Montréal

Räumungsstatus Ihrer Straße in Montreal: Alarm „Auto umstellen“

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Info-Neige Montréal** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **API-Schlüssel**: Ihr eigener Schlüssel (`apikey`) für die Schneeräumungs-API der Stadt Montreal, zu beantragen über das Formular auf der [Seite der offenen Daten](https://donnees.montreal.ca/dataset/deneigement). Er gilt eine Saison (15. November bis 15. April) und wird jedes Jahr neu beantragt; wählen Sie die Produktionsumgebung. Die mitgelieferte ConsumerID wird hier nicht gebraucht.
- **Straßenseiten-ID**: die `COTE_RUE_ID` der Straßenseite, auf der Sie parken. Entnehmen Sie sie der [statischen GÉOBASE double](https://donnees.montreal.ca/dataset/geobase-double-statique) der laufenden Saison (CSV-Datei: nach `NOM_VOIE`, dem Adressbereich `DEBUT_ADRESSE` bis `FIN ADRESSE` und `COTE`, rechts oder links filtern). Die laufend aktualisierte GÉOBASE kann andere IDs als die API liefern.
- **Aktualisierungsintervall**: wie oft der Dienst abgefragt wird (5 min bis 1 h, standardmäßig 5 min: die Stadt erlaubt eine Abfrage alle 5 Minuten pro Schlüssel).

Speichern Sie und klicken Sie auf **Verbindung testen**. Der Dienst deckt nur Montreal ab; die Integration nutzt den Online-Dienst (Cloud), in Ihrem lokalen Netzwerk wird nichts gelesen.

## Nutzung

Sobald die Straßenseiten-ID gesetzt ist, starten Sie eine Suche in Gladys und fügen das Gerät **Info-Neige** hinzu. Es hat zwei schreibgeschützte Werte: **Auto umstellen** (1, wenn eine Räumung geplant oder auf einen Termin neu geplant ist oder eine Verladung im Gange ist) und **Räumungsstatus** (Code der Stadt: 0 verschneit, 1 geräumt, 2 geplant, 3 neu zu planen, 4 neu geplant, 5 Verladung läuft, 9 warten auf Informationen, 10 keiner). Eine neu zu planende oder neu geplante Straßenseite schaltet **Auto umstellen** nur ein, wenn die Stadt ihr neue Termine gegeben hat. Die API liefert nur geänderte Straßenseiten: die Integration behält den letzten bekannten Status zwischen zwei Abfragen.

## Szenen und Dashboards

- Auslöser: **Auto umstellen** (ausgelöst, wenn das Auto weg muss, einmal pro Ereignis) und **Räumungsstatus geändert**. Beide lassen sich nach Gerät filtern und liefern `status_code`, `status`, `status_fr` und `updated_at` an die Szene. Nach einem Neustart löst die erste Abfrage nichts aus.
- Szenenaktion: **Räumungsstatus aktualisieren** fragt den Dienst sofort ab und liefert `move_car`, `status_code` und `status`. Sie löst nie einen Auslöser aus.
- Widget: **Schneeräumung** zeigt den Live-Alarm, den Status, die letzte Aktualisierung und einen Aktualisieren-Button.

## Grenzen

Die Schneeräumungs-API der Stadt hängt von Ihrem Schlüssel (eine Saison gültig) und den veröffentlichten Daten ab: Ein Status kann der Realität hinterherhinken. Verlassen Sie sich nicht allein darauf, um ein Abschleppen zu vermeiden.

Daten: Stadt Montreal, Lizenz [CC BY 4.0](https://donnees.montreal.ca/pages/licence-d-utilisation).

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/issues).
