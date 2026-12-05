# Info-Neige Montréal

Räumungsstatus Ihrer Straße in Montreal: Alarm „Auto umstellen“

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Info-Neige Montréal** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **API-Token**: das Token der Stadt Montreal für die Planif-Neige-API.
- **Straßenseiten-ID**: die `coteRueId` der Straßenseite, auf der Sie parken, aus den offenen Daten der Stadt (Datensatz zur Schneeräumung).
- **Aktualisierungsintervall**: wie oft der Dienst abgefragt wird (60 s bis 1 h, standardmäßig 5 min).

Speichern Sie und klicken Sie auf **Verbindung testen**. Der Dienst deckt nur Montreal ab; die Integration nutzt den Online-Dienst (Cloud), in Ihrem lokalen Netzwerk wird nichts gelesen.

## Nutzung

Sobald die Straßenseiten-ID gesetzt ist, starten Sie eine Suche in Gladys und fügen das Gerät **Info-Neige** hinzu. Es hat zwei schreibgeschützte Werte: **Auto umstellen** (1, wenn eine Räumung geplant, neu geplant oder eine Verladung im Gange ist) und **Räumungsstatus** (Code der Stadt: 0 verschneit, 1 geräumt, 2 geplant, 3 neu geplant, 4 wird neu geplant, 5 Verladung läuft, 10 frei). Eine Straßenseite ohne aktuellen Einsatz behält ihren letzten Code und zeigt **Auto umstellen** auf 0.

## Szenen und Dashboards

- Auslöser: **Auto umstellen** (ausgelöst, wenn das Auto weg muss, einmal pro Ereignis) und **Räumungsstatus geändert**. Beide lassen sich nach Gerät filtern und liefern `status_code`, `status`, `status_fr` und `updated_at` an die Szene. Nach einem Neustart löst die erste Abfrage nichts aus.
- Szenenaktion: **Räumungsstatus aktualisieren** fragt den Dienst sofort ab und liefert `move_car`, `status_code` und `status`. Sie löst nie einen Auslöser aus.
- Widget: **Schneeräumung** zeigt den Live-Alarm, den Status, die letzte Aktualisierung und einen Aktualisieren-Button.

## Grenzen

Die Planif-Neige-API der Stadt hängt von ihrem Token und den veröffentlichten Daten ab: Ein Status kann der Realität hinterherhinken. Verlassen Sie sich nicht allein darauf, um ein Abschleppen zu vermeiden.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/issues).
