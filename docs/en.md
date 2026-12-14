# Brunt Blind Engine

Control your Brunt Blind Engine blind motors from Gladys: open, close, set a position and read the battery. The integration talks to the Brunt cloud (the service behind the Brunt app), so an internet connection and your Brunt account are required. There is no local connection.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Brunt Blind Engine** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Brunt e-mail** and **Brunt password**: the account you use in the Brunt app.
- **Refresh interval (s)**: how often the blinds are read (60 s minimum, 300 s by default).

Use **Test the connection** to check the account. Then open the **Discovery** tab and add your blinds.

## Usage

Each blind engine becomes a device with three features:

- **Position** (0 % closed, 100 % open): drag it or set it in a scene.
- **Open / close**: open, close or stop the blind.
- **Battery**: the battery level of the motor.

The state is read from the cloud at the chosen interval: a blind moved with the app or the remote shows up at the next refresh.

## Scenes and dashboards

- Triggers: **Blind battery low** (battery under 20 %, fired once) and **Blind moved** (a blind opened or closed outside Gladys, with direction, position and previous position).
- Actions: **Set blind position** (device and 0-100 %) and **Refresh the blinds**.
- Widget **Blinds**: position and battery of each blind, with a refresh button.

## Notes

The integration uses the unofficial Brunt cloud API, like the Home Assistant integration: Brunt may change it without notice. Your password is stored by Gladys and is never written to the logs.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-brunt-blind-engine/issues).
