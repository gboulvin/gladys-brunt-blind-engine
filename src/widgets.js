// -----------------------------------------------------------------------------
// Dashboard widget: the state of the blinds at a glance, with a refresh button.
// Declarative content (see the SDK README): the core renders it.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { LOW_BATTERY_THRESHOLD } from './devices/blind.js';
import { isConfigured, listBlinds, refreshAll } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

// Widget key, as declared in the manifest `widgets` field.
export const BLINDS_STATUS_WIDGET = 'blinds_status';

const REFRESH_ACTION = 'refresh';

function describe(blind) {
  const position = blind.position === null ? '?' : `${blind.position}%`;
  const battery = blind.battery === null ? '' : ` · ${blind.battery}%`;
  return `${position}${battery}`;
}

function colorOf(blind) {
  if (blind.battery !== null && blind.battery < LOW_BATTERY_THRESHOLD) {
    return WIDGET_COLORS.WARNING;
  }
  return blind.moving ? WIDGET_COLORS.INFO : WIDGET_COLORS.SUCCESS;
}

export const WIDGETS = {
  [BLINDS_STATUS_WIDGET]: {
    async get() {
      logger.debug(`onWidgetGet <- ${BLINDS_STATUS_WIDGET}`);
      const blinds = listBlinds().filter((blind) => blind.position !== undefined);
      const components = [];
      if (!isConfigured()) {
        components.push({
          type: 'text',
          text: {
            en: 'Enter your Brunt account in the integration settings.',
            fr: "Renseignez votre compte Brunt dans les réglages de l'intégration.",
            de: 'Geben Sie Ihr Brunt-Konto in den Einstellungen der Integration ein.',
            es: 'Introduzca su cuenta de Brunt en los ajustes de la integración.',
          },
        });
      } else if (blinds.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No blind read yet.',
            fr: 'Aucun store lu pour le moment.',
            de: 'Noch keine Jalousie gelesen.',
            es: 'Todavía no se ha leído ninguna persiana.',
          },
        });
      } else {
        components.push({
          type: 'status',
          items: blinds.slice(0, 10).map((blind) => ({
            label: blind.name.slice(0, 40),
            icon: 'layers',
            value: describe(blind),
            color: colorOf(blind),
          })),
        });
      }
      components.push({
        type: 'button',
        label: {
          en: 'Refresh',
          fr: 'Actualiser',
          de: 'Aktualisieren',
          es: 'Actualizar',
        },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: REFRESH_ACTION, params: {} },
      });
      return { ttl_seconds: 60, components };
    },

    async action(gladys, { actionKey }) {
      logger.info(`onWidgetAction <- ${BLINDS_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === REFRESH_ACTION) {
        await refreshAll(gladys);
        return {
          en: 'Blinds refreshed',
          fr: 'Stores actualisés',
          de: 'Jalousien aktualisiert',
          es: 'Persianas actualizadas',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
