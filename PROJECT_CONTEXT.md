
# GAME 101 — PROJECT CONTEXT

## 1. Identidad

Nombre: GAME 101

Lema oficial:
THE PARTY STARTS HERE

Concepto:
Aplicación web de juegos sociales para grupos de amigos,
utilizando inicialmente un único dispositivo compartido.

Estética:
Futurista, tecnológica, neón moderno y pequeños detalles arcade.

Identidad visual:
- Fondo principal: #090B16
- Superficies: #171A2B
- Púrpura: #A855F7
- Cian: #00D9FF
- Naranja: #FF9B42

Plataforma:
GitHub Pages.

Tecnología:
HTML, CSS y JavaScript nativo.

No se requieren cuentas, servidores ni APIs externas
para el funcionamiento inicial.

## 2. Objetivo

Crear una aplicación modular de juegos sociales.

Los primeros juegos previstos son:

- TABOO
- LA BOMBA
- IMPOSTOR

Se podrán añadir juegos adicionales sin rediseñar
la interfaz principal.

## 3. Arquitectura

Tres capas independientes:

1. Interfaz general GAME 101.
2. Motor común de juegos.
3. Módulos individuales.

La interfaz general no contiene reglas particulares
de ningún juego.

El motor no contiene mecánicas específicas de los juegos.

Cada juego está aislado en su propia carpeta.

La incorporación de un nuevo juego no debe obligar
a modificar el diseño principal ni la navegación.

## 4. Contrato de integración

Cada módulo debe definir:

- id
- name
- getConfig()
- start(context)
- render(container)
- destroy()

El identificador debe ser único.

El módulo debe gestionar sus propios estados,
reglas, pantallas y recursos.

No debe sobrescribir estilos ni funciones globales.

Debe liberar temporizadores, listeners y recursos
cuando se invoque destroy().

El motor proporciona el contexto de jugadores,
configuración e identificador de sesión.

## 5. Interfaz

Pantallas generales:

- Juegos
- Jugadores
- Récords
- Ajustes

La pantalla de inicio obtiene los juegos del registro.

No se escribirán tarjetas individuales a mano
en la interfaz principal.

La navegación general permanece independiente
de los módulos de juego.

### 5.1. Diseño principal congelado

La interfaz principal CORE 1.0 ha sido aprobada.

Se considera estable y no debe modificarse
como consecuencia de incorporar nuevos juegos,
animaciones o funcionalidades independientes.

Los cambios visuales de la interfaz principal
requieren autorización expresa.

Se debe conservar:

- Composición general.
- Cabecera.
- Navegación inferior.
- Tarjetas de juegos.
- Colores.
- Tipografía y jerarquía visual.
- Distribución responsive.

Las nuevas funcionalidades deben integrarse
mediante componentes independientes siempre
que sea técnicamente posible.

## 6. Identidad audiovisual

### 6.1. Logotipo oficial

Identidad tipográfica:
GAME 101

Lema:
THE PARTY STARTS HERE

El logotipo debe conservar la estética tecnológica
y neón de la aplicación.

Colores principales del logotipo:
- GAME: blanco.
- 101: cian #00D9FF.
- Efectos complementarios: púrpura #A855F7.

### 6.2. Cinemática de entrada

Versión:
INTRO 1.0

Objetivo:
Presentar la identidad GAME 101 al acceder
a la aplicación.

Secuencia visual:

1. Fondo oscuro tecnológico.
2. Aparición de cuadrícula y partículas.
3. Activación SYSTEM ONLINE.
4. Destello de energía cian.
5. Entrada animada de GAME.
6. Entrada animada de 101.
7. Iluminación del logotipo completo.
8. Aparición del lema THE PARTY STARTS HERE.
9. Transición hacia la aplicación principal.

Duración aproximada:
5 segundos.

Comportamiento:

- Se reproduce una vez por sesión de pestaña.
- No se repite al navegar entre secciones.
- Incluye botón SALTAR INTRO.
- Permite saltar mediante la tecla Escape.
- Respeta prefers-reduced-motion.
- No debe bloquear la aplicación si falla su lógica.
- No debe modificar ni sustituir el contenido principal.
- Funciona en móvil, tablet y PC.

### 6.3. Independencia de la intro

Archivos propios:

- assets/css/intro.css
- assets/js/intro.js

La intro se implementa como una capa independiente
sobre la aplicación.

No debe incorporar dependencias dentro de app.js
ni alterar la arquitectura del motor.

Las futuras modificaciones de la intro deben
mantener aislados sus estilos y su lógica.

## 7. Diseño responsive

La aplicación debe funcionar en:

- Móvil.
- Tablet.
- PC.

Las animaciones deben adaptarse al tamaño
y orientación de la pantalla.

Se debe evitar que los efectos visuales
generen desplazamientos horizontales.

## 8. Almacenamiento

Almacenamiento local del navegador.

Información:

- Jugadores.
- Preferencias.
- Récords.
- Datos individuales de cada juego.

Los datos deben estar versionados y validados.

## 9. PWA

La aplicación tendrá:

- Manifest.
- Service worker.
- Caché de archivos propios.
- Funcionamiento offline después de la carga inicial.

Las actualizaciones deben evitar mezclar recursos
de diferentes versiones durante una partida.

Versión actual de caché:
game101-core-1.8.0

Los nuevos recursos deben incorporarse a APP_FILES
cuando se añadan al proyecto.

## 10. Reglas tecnológicas

Todo el proyecto se construirá mediante
código propio publicado en GitHub.

Tecnologías permitidas:

- HTML.
- CSS.
- JavaScript nativo.
- APIs nativas del navegador cuando sean necesarias.

No utilizar:

- Vídeos MP4 externos.
- Animaciones alojadas en servicios externos.
- Imágenes externas obligatorias.
- APIs de terceros obligatorias.
- Servidores externos obligatorios.
- Dependencias externas necesarias para iniciar
  o utilizar la aplicación.

Los efectos visuales y las animaciones deben
implementarse con código propio siempre que
sea técnicamente viable.

La aplicación debe priorizar ligereza,
compatibilidad y funcionamiento offline.

## 11. Organización de archivos

Estructura actual:

GAME-101/
│
├── index.html
├── manifest.json
├── sw.js
├── PROJECT_CONTEXT.md
│
├── games/
│   ├── template/index.js
│   ├── buscador/index.js
│   ├── bomb/ (index.js, challenges.js, fuse.js, bomb.css)
│   ├── impostor/ (index.js, rules.js, words.js, impostor.css)
│   └── taboo/ (index.js, taboo.css, words.js)
└── assets/
    ├── css/
    │   ├── tokens.css
    │   ├── reset.css
    │   ├── profiles.css
    │   ├── layout.css
    │   ├── components.css
    │   ├── navigation.css
    │   ├── responsive.css
    │   └── intro.css
    │
    └── js/
        ├── app.js
        ├── intro.js
        ├── router.js
        ├── registry.js
        ├── storage.js
        ├── rewards.js
        ├── groups.js
        ├── championship.js
        ├── profiles.js
        ├── statistics.js
        ├── avatars.js
        ├── players.js
        ├── settings.js
        ├── module-loader.js
        ├── game-launcher.js
        └── game-engine.js

## 12. Estado actual

Versión:
CORE 1.8.0 — Logros, grupos y campeonatos.

Implementado en CORE 1.0:

- Identidad visual inicial.
- Pantalla principal.
- Navegación.
- Gestión local de jugadores.
- Preferencias generales.
- Registro inicial de juegos.
- Estructura inicial del motor.
- Manifest y service worker.

Añadido en CORE 1.1.0:

- Logotipo audiovisual GAME 101.
- Cinemática de entrada.
- Efectos de luz y energía.
- Partículas y cuadrícula tecnológica.
- Animación de aparición del logotipo.
- Lema oficial.
- Botón para saltar introducción.
- Control de reproducción por sesión.
- Compatibilidad con movimiento reducido.
- Caché de los nuevos recursos.

Desde CORE 1.2 y 1.3

- GameLauncher selecciona participantes, ModuleLoader importa el módulo y GameEngine controla la sesión.
- TABOO admite turnos individuales, contrarreloj y equipos. Baraja de 200 tarjetas.
- Cada partida terminada genera un registro local con gameId, gameName, description, mode, duration, rounds, results y createdAt. Cada resultado identifica al jugador por id y guarda puntos, aciertos, infracciones, pases y desenlace. Las estadísticas se calculan sobre el historial.
- Las actualizaciones del service worker esperan al cierre de las pestañas activas.

CORE 1.4.0

- El botón destacado utiliza el registro y abre el mismo lanzador que las tarjetas.
- TABOO permanece intacto.
- LA BOMBA para 2–20 jugadores. Rondas y Supervivencia con retos fijos, distintos en cada pase o de dos y tres respuestas. La mecha dibujada en canvas sigue el tiempo de la ronda. Los pases no reinician el reloj. Se conservan las marcas anteriores del modo fijo.
- IMPOSTOR para 3–20 jugadores, Doble amenaza desde 5. Seis modos, votación pública o privada, desempate, opción de última oportunidad y estadísticas. Los roles se revelan manteniendo pulsado. El reparto activo y las papeletas no se guardan en localStorage. Los resultados incluyen roles al acabar. Las parejas propias quedan en el dispositivo.
- 660 parejas en 15 categorías. El nivel modifica las reglas de pistas y debate. Interrogatorio usa únicamente Lugares. Las respuestas y los intentos finales se validan en grupo.
- APP_FILES incluye todas las dependencias. Al actualizar, cerrar las pestañas de la versión anterior.

CORE 1.5.0

- Jugadores y Récords incorporan perfiles, avatares SVG locales y clasificación por juego. No se modifican los tres módulos.
- Se conserva el formato de datos v1. El campo avatar es opcional, con inicial por defecto y color de la paleta. La selección de participantes utiliza la misma imagen.
- Los resultados se agrupan por id, en orden de guardado y sin reescribir el historial. No se suman puntos de juegos diferentes. Las entradas sin resultados individuales solo aparecen en Historial.
- La clasificación ordena por victorias, porcentaje y partidas. Empate o derrota interrumpen la racha. Los votos de IMPOSTOR siguen el criterio de su módulo. Las marcas de TABOO y LA BOMBA se separan por configuración.
- Los jugadores eliminados conservan sus resultados históricos. Al recrearlos se genera una identidad nueva.

CORE 1.8.0

- Logros, niveles y medallas calculados sobre resultados por id. Premios cosméticos en los niveles 6, 11, 21, 36 y 51.
- Los grupos permiten seleccionar participantes en el lanzador y en las copas. Se conservan en gameData.groups.
- Campeonatos de 2 a 10 partidas en gameData.cups. Se enlaza cada ronda por sessionId al primer resultado de la sesión. El podio comparte posiciones si coinciden puntos y victorias.
- El buscador es un módulo de presentación sin mecánicas ni resultados. No participa en estadísticas ni en campeonatos. Su estado de presentación es temporal y no constituye una medida de seguridad.

Pendiente

- Comprobar dispositivos físicos, ajustar el equilibrio de roles y revisar la dificultad de las parejas tras las primeras partidas.

## 13. Normas permanentes de desarrollo

1. No modificar la interfaz principal sin autorización.
2. No incorporar dependencias externas obligatorias.
3. No copiar código ni recursos del antiguo GAME 101.
4. No introducir reglas de juego en la interfaz general.
5. No duplicar funciones comunes.
6. Mantener independientes los módulos de juegos.
7. Mantener independientes los efectos audiovisuales.
8. Actualizar este documento con cada versión.
9. Revisar la compatibilidad antes de modificar archivos comunes.
10. Entregar siempre archivos completos y listos para copiar.
11. No introducir cambios que puedan romper funcionalidades existentes.
12. Priorizar estabilidad, rendimiento y compatibilidad móvil.

GAME 101 debe evolucionar mediante módulos
independientes, conservando su identidad y
su interfaz principal.
