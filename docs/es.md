# Info-Neige Montréal

Estado de la retirada de nieve de su calle en Montreal: aviso «mueva el coche»

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Info-Neige Montréal** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Token de la API**: el token que da la Ciudad de Montreal para la API Planif-Neige.
- **Id del lado de la calle**: el `coteRueId` del lado de la calle donde estaciona, en los datos abiertos de la Ciudad (conjunto de datos de retirada de nieve).
- **Intervalo de actualización**: frecuencia de lectura del servicio (de 60 s a 1 h, 5 min por defecto).

Guarde y pulse **Probar la conexión**. El servicio solo cubre Montreal; la integración usa el servicio en línea (nube), no se lee nada de su red local.

## Uso

Con el id configurado, lance una búsqueda en Gladys y añada el dispositivo **Info-Neige**. Tiene dos valores de solo lectura: **Mover el coche** (1 cuando hay una retirada planificada, replanificada o una carga en curso) y **Estado de la retirada** (código de la Ciudad: 0 con nieve, 1 despejado, 2 planificado, 3 replanificado, 4 será replanificado, 5 carga en curso, 10 libre). Un lado de la calle sin operación reciente conserva su último código y muestra **Mover el coche** en 0.

## Escenas y paneles

- Disparadores: **Mover el coche** (se emite cuando hay que mover el coche, una vez por episodio) y **Estado de la retirada modificado**. Se pueden filtrar por dispositivo y dan a la escena `status_code`, `status`, `status_fr` y `updated_at`. Tras un reinicio, la primera lectura no emite nada.
- Acción de escena: **Actualizar el estado de la retirada de nieve** lee el servicio al instante y devuelve `move_car`, `status_code` y `status`. Nunca emite un disparador.
- Widget: **Retirada de nieve** muestra el aviso en directo, el estado, la última actualización y un botón de actualización.

## Límites

La API Planif-Neige de la Ciudad depende de su token y de los datos publicados: un estado puede ir por detrás de la realidad. No se fíe solo de ella para evitar una grúa.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/issues).
