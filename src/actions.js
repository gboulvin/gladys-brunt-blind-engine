// Manifest actions: buttons of the Configuration screen. The resolved message
// is shown under the button.

import { configureClient, buildDiscoveredDevices } from './devices/index.js';

export const ACTIONS = {
  // Log in to the Brunt cloud and count the blinds of the account.
  async test_connection(gladys, { config }) {
    configureClient(config);
    try {
      const devices = await buildDiscoveredDevices(gladys);
      if (devices.length === 0 && !(config.username && config.password)) {
        return {
          en: 'Enter your Brunt e-mail and password first.',
          fr: "Renseignez d'abord l'e-mail et le mot de passe Brunt.",
          de: 'Geben Sie zuerst Ihre Brunt-E-Mail und Ihr Passwort ein.',
          es: 'Introduzca primero su correo y contraseña de Brunt.',
        };
      }
      const count = devices.length;
      return {
        en: `Connected: ${count} blind(s) found.`,
        fr: `Connecté : ${count} store(s) trouvé(s).`,
        de: `Verbunden: ${count} Jalousie(n) gefunden.`,
        es: `Conectado: ${count} persiana(s) encontrada(s).`,
      };
    } catch (err) {
      // The message never carries the credentials.
      return {
        en: `Connection failed: ${err.message}`,
        fr: `Échec de la connexion : ${err.message}`,
        de: `Verbindung fehlgeschlagen: ${err.message}`,
        es: `Error de conexión: ${err.message}`,
      };
    }
  },
};
