# Brunt Blind Engine

Controla desde Gladys tus motores de persianas Brunt Blind Engine: abrir, cerrar, fijar una posición y leer la batería. La integración usa la nube de Brunt (el servicio detrás de la app Brunt): hacen falta conexión a internet y tu cuenta de Brunt. No hay conexión local.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Brunt Blind Engine** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abre la pestaña **Configuración** y rellena:

- **Correo de Brunt** y **Contraseña de Brunt**: la cuenta de la app Brunt.
- **Intervalo de actualización (s)**: cada cuánto se leen las persianas (mínimo 60 s, 300 s por defecto).

El botón **Probar la conexión** comprueba la cuenta. Después abre la pestaña **Descubrimiento** y añade tus persianas.

## Uso

Cada motor se convierte en un dispositivo con tres funciones:

- **Posición** (0 % cerrada, 100 % abierta): arrastra el control o fíjala en una escena.
- **Abrir / cerrar**: abre, cierra o detiene la persiana.
- **Batería**: nivel de batería del motor.

El estado se lee de la nube en el intervalo elegido: una persiana movida con la app o el mando aparece en la siguiente actualización.

## Escenas y paneles

- Disparadores: **Batería de persiana baja** (por debajo del 20 %, una sola vez) y **Persiana movida** (abierta o cerrada fuera de Gladys, con sentido, posición y posición anterior).
- Acciones: **Fijar posición de persiana** (dispositivo y 0-100 %) y **Actualizar las persianas**.
- Widget **Persianas**: posición y batería de cada persiana, con botón de actualización.

## Notas

La integración usa la API de nube no oficial de Brunt, como la integración de Home Assistant: Brunt puede cambiarla sin aviso. Gladys guarda tu contraseña y nunca se escribe en los registros.

## Ayuda

¿Dudas o problemas? Pregunta en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-brunt-blind-engine/issues).
