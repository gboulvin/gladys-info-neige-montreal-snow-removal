# Info-Neige Montréal

Snow removal status for your street in Montreal: "move the car" trigger

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Info-Neige Montréal** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **API key**: your own key (`apikey`) for the snow removal API of the City of Montreal, requested through the form linked from the [open data page](https://donnees.montreal.ca/dataset/deneigement). It is valid for one season (15 November to 15 April) and must be requested again each year; pick the production environment. The ConsumerID that comes with the key is not needed here.
- **Street side id**: the `COTE_RUE_ID` of the street side where you park. Take it from the [static double GÉOBASE](https://donnees.montreal.ca/dataset/geobase-double-statique) of the current season (CSV file: filter on `NOM_VOIE`, the address range `DEBUT_ADRESSE` to `FIN ADRESSE` and `COTE`, right or left). The continuously updated GÉOBASE can give ids that differ from the API's.
- **Refresh interval**: how often the service is read (5 min to 1 h, 5 min by default: the City allows one read every 5 minutes per key).

Save, then press **Test the connection**. The service only covers Montreal; the integration talks to the online service (cloud), nothing is read on your local network.

## Usage

Once the street side id is set, run a scan in Gladys and add the **Info-Neige** device. It has two read-only values: **Move the car** (1 when snow removal is scheduled or rescheduled to a date, or loading is in progress) and **Snow removal status** (the code of the City: 0 snowy, 1 cleared, 2 scheduled, 3 to be rescheduled, 4 rescheduled, 5 loading in progress, 9 awaiting information, 10 none). A street side to be rescheduled or rescheduled only turns **Move the car** on when the City gave it new dates. The API only returns the street sides that changed: the integration keeps the last known state between two reads.

## Scenes and dashboards

- Triggers: **Move the car** (fired when the car must be moved, once per episode) and **Snow removal status changed**. Both can be filtered by device and give `status_code`, `status`, `status_fr` and `updated_at` to the scene. After a restart, the first read fires nothing.
- Scene action: **Refresh the snow removal status** reads the service now and returns `move_car`, `status_code` and `status`. It never fires a trigger.
- Widget: **Snow removal** shows the live alert, the status, the last update and a refresh button.

## Limits

The City's snow removal API depends on your key, valid for one season, and by the data it publishes: a status can lag behind reality. Never rely on it alone to avoid a tow.

Data: City of Montreal, [CC BY 4.0](https://donnees.montreal.ca/pages/licence-d-utilisation) licence.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/issues).
