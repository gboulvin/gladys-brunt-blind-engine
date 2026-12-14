# Brunt Blind Engine

Steuern Sie Ihre Brunt-Blind-Engine-Jalousiemotoren aus Gladys: öffnen, schließen, eine Position setzen und den Batteriestand lesen. Die Integration nutzt die Brunt-Cloud (den Dienst hinter der Brunt-App): Sie benötigen eine Internetverbindung und Ihr Brunt-Konto. Es gibt keine lokale Verbindung.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Brunt Blind Engine** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **Brunt-E-Mail** und **Brunt-Passwort**: das Konto der Brunt-App.
- **Aktualisierungsintervall (s)**: wie oft die Jalousien gelesen werden (mindestens 60 s, standardmäßig 300 s).

Mit **Verbindung testen** prüfen Sie das Konto. Öffnen Sie dann den Tab **Erkennung** und fügen Sie Ihre Jalousien hinzu.

## Verwendung

Jeder Motor wird zu einem Gerät mit drei Funktionen:

- **Position** (0 % geschlossen, 100 % offen): per Regler oder in einer Szene einstellbar.
- **Öffnen / Schließen**: Jalousie öffnen, schließen oder stoppen.
- **Batterie**: Batteriestand des Motors.

Der Zustand wird im gewählten Intervall aus der Cloud gelesen: Eine mit App oder Fernbedienung bewegte Jalousie erscheint bei der nächsten Aktualisierung.

## Szenen und Dashboards

- Auslöser: **Jalousie-Batterie schwach** (unter 20 %, einmalig) und **Jalousie bewegt** (außerhalb von Gladys geöffnet oder geschlossen, mit Richtung, Position und vorheriger Position).
- Aktionen: **Jalousieposition setzen** (Gerät und 0-100 %) und **Jalousien aktualisieren**.
- Widget **Jalousien**: Position und Batterie jeder Jalousie, mit Aktualisieren-Schaltfläche.

## Hinweise

Die Integration nutzt die inoffizielle Brunt-Cloud-API, wie die Home-Assistant-Integration: Brunt kann sie ohne Vorankündigung ändern. Ihr Passwort wird von Gladys gespeichert und nie in Logs geschrieben.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-brunt-blind-engine/issues).
