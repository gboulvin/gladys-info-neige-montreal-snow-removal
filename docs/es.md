# Info-Neige Montréal

Estado de la retirada de nieve de su calle en Montreal: aviso «mueva el coche»

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Info-Neige Montréal** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Clave de la API**: su propia clave (`apikey`) para la API de retirada de nieve de la Ciudad de Montreal, que se pide con el formulario indicado en la [página de datos abiertos](https://donnees.montreal.ca/dataset/deneigement). Vale una temporada (del 15 de noviembre al 15 de abril) y se vuelve a pedir cada año; elija el entorno de producción. El ConsumerID que llega con la clave no hace falta aquí.
- **Id del lado de la calle**: el `COTE_RUE_ID` del lado de la calle donde estaciona. Tómelo de la [GÉOBASE double estática](https://donnees.montreal.ca/dataset/geobase-double-statique) de la temporada en curso (archivo CSV: filtre por `NOM_VOIE`, el rango de direcciones `DEBUT_ADRESSE` a `FIN ADRESSE` y `COTE`, derecho o izquierdo). La GÉOBASE actualizada de forma continua puede dar ids distintos de los de la API.
- **Intervalo de actualización**: frecuencia de lectura del servicio (de 5 min a 1 h, 5 min por defecto: la Ciudad permite una lectura cada 5 minutos por clave).

Guarde y pulse **Probar la conexión**. El servicio solo cubre Montreal; la integración usa el servicio en línea (nube), no se lee nada de su red local.

## Uso

Con el id configurado, lance una búsqueda en Gladys y añada el dispositivo **Info-Neige**. Tiene dos valores de solo lectura: **Mover el coche** (1 cuando hay una retirada planificada o replanificada a una fecha, o una carga en curso) y **Estado de la retirada** (código de la Ciudad: 0 con nieve, 1 despejada, 2 planificada, 3 por replanificar, 4 replanificada, 5 carga en curso, 9 en espera de información, 10 ninguno). Un lado de la calle por replanificar o replanificado solo enciende **Mover el coche** si la Ciudad le dio nuevas fechas. La API solo devuelve los lados de calle modificados: la integración conserva el último estado conocido entre dos lecturas.

## Escenas y paneles

- Disparadores: **Mover el coche** (se emite cuando hay que mover el coche, una vez por episodio) y **Estado de la retirada modificado**. Se pueden filtrar por dispositivo y dan a la escena `status_code`, `status`, `status_fr` y `updated_at`. Tras un reinicio, la primera lectura no emite nada.
- Acción de escena: **Actualizar el estado de la retirada de nieve** lee el servicio al instante y devuelve `move_car`, `status_code` y `status`. Nunca emite un disparador.
- Widget: **Retirada de nieve** muestra el aviso en directo, el estado, la última actualización y un botón de actualización.

## Límites

La API de retirada de nieve de la Ciudad depende de su clave, válida una temporada, y de los datos publicados: un estado puede ir por detrás de la realidad. No se fíe solo de ella para evitar una grúa.

Datos: Ciudad de Montreal, licencia [CC BY 4.0](https://donnees.montreal.ca/pages/licence-d-utilisation).

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/issues).
