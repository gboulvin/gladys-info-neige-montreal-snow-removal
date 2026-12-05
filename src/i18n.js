// Multi-language messages ({ en, fr, de, es }), shared by the action results,
// the widget and the connection status.

export const MSG = {
  notConfigured: {
    en: 'Enter your API token and the street side id in the configuration first.',
    fr: "Renseignez d'abord le jeton d'API et l'identifiant du côté de rue dans la configuration.",
    de: 'Tragen Sie zuerst das API-Token und die Straßenseiten-ID in der Konfiguration ein.',
    es: 'Introduzca primero el token de la API y el id del lado de la calle en la configuración.',
  },
  failed: (reason) => ({
    en: `Info-Neige request failed: ${reason}`,
    fr: `La requête Info-Neige a échoué : ${reason}`,
    de: `Die Info-Neige-Anfrage ist fehlgeschlagen: ${reason}`,
    es: `La solicitud a Info-Neige ha fallado: ${reason}`,
  }),
  connectionOk: (label) => ({
    en: `Connection OK. Status of your street side: ${label.en}.`,
    fr: `Connexion réussie. État de votre côté de rue : ${label.fr}.`,
    de: `Verbindung erfolgreich. Status Ihrer Straßenseite: ${label.de}.`,
    es: `Conexión correcta. Estado de su lado de la calle: ${label.es}.`,
  }),
  refreshed: (label) => ({
    en: `Updated: ${label.en}.`,
    fr: `Mis à jour : ${label.fr}.`,
    de: `Aktualisiert: ${label.de}.`,
    es: `Actualizado: ${label.es}.`,
  }),
};
