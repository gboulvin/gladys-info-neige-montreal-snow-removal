# Info-Neige Montréal

Snow removal status for your street in Montreal: "move the car" trigger

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Info-Neige Montréal** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **API token**: the token the City of Montreal gives for the Planif-Neige API.
- **Street side id**: the `coteRueId` of the street side where you park, found in the City's open data (snow removal dataset).
- **Refresh interval**: how often the service is read (60 s to 1 h, 5 min by default).

Save, then press **Test the connection**. The service only covers Montreal; the integration talks to the online service (cloud), nothing is read on your local network.

## Usage

Once the street side id is set, run a scan in Gladys and add the **Info-Neige** device. It has two read-only values: **Move the car** (1 when snow removal is planned, rescheduled or loading is in progress) and **Snow removal status** (the code of the City: 0 snowy, 1 cleared, 2 planned, 3 rescheduled, 4 will be rescheduled, 5 loading in progress, 10 clear). A street side with no recent operation keeps its last status code and shows **Move the car** at 0.

## Scenes and dashboards

- Triggers: **Move the car** (fired when the car must be moved, once per episode) and **Snow removal status changed**. Both can be filtered by device and give `status_code`, `status`, `status_fr` and `updated_at` to the scene. After a restart, the first read fires nothing.
- Scene action: **Refresh the snow removal status** reads the service now and returns `move_car`, `status_code` and `status`. It never fires a trigger.
- Widget: **Snow removal** shows the live alert, the status, the last update and a refresh button.

## Limits

The City's Planif-Neige API is limited by its token and by the data it publishes: a status can lag behind reality. Never rely on it alone to avoid a tow.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/issues).
