# Bolsa de Night City

Simulador de bolsa multijugador para Cyberpunk RED. Hay cuatro bolsas, cada una con su índice:

| Bolsa | Índice | Corpos |
|---|---|---|
| Bolsa Arasaka | ARS 500 | las tres facciones: Kiji, Taka y Hato |
| Bolsa Militech | MTI 2000 | Militech |
| Mercado Americano | NUSA 100 | Biotechnica, Ziggurat, Petrochem, Continental Brands, Rocklin Augmentics, Network 54, Trauma Team y Danger Girl |
| Mercado Extranjero | EURASIA 50 | SovOil y Zhirafa |

Cada semana tira 1d60 por bolsa, mueve los precios según un ciclo tipo Wyckoff y arma el noticiero de N54. La Mano Negra tira, edita y publica la semana (o adelanta varias de golpe); los jugadores compran y venden a mercado y ven cómo cerró cada bolsa, nunca las tiradas. Los gráficos se ven por semana o por mes. La bolsa abre con al menos 12 semanas de historia, y ninguna acción baja de 0,50 Ed ni ningún índice de 1 punto.

**Página:** https://412302-sosa.github.io/bolsa-night-city/

## La mesa: jugadas y eventos

- **Jugadas de los jugadores.** Desde «Mi cuenta», cada jugador manda una jugada por semana con su tirada de Cyberpunk RED (estadística + habilidad + 1d10 + Suerte). La Mano Negra la aprueba en Mano Negra → Semana y se aplica al tirar la semana. Hay cuatro: mover una bolsa, hackearla, leer una bolsa y auditar una corpo. Las reglas completas están en la pestaña Reglas.
- **Eventos de la partida.** La Mano Negra carga lo que pasó en la sesión (a qué corpo o bolsa le pega y qué tan fuerte). Mueve los precios y sale como «Último momento» en el noticiero.

## Economía

Dividendos cada 13 semanas, órdenes automáticas (comprar si baja, vender si cae o si sube), préstamos del fixer con cobradores, quiebras y salidas a bolsa de corpos nuevas. Todo se calcula cuando la Mano Negra publica la semana; el detalle está en la pestaña Reglas.

**Banco.** En «Mi cuenta» → «Banco», cada jugador carga lo que cobra o gasta en la partida (ingreso o egreso, monto y concepto). Es un pacto de caballeros: no hay control automático, pero cada movimiento queda en su lista con el concepto, a la Mano Negra le llega un aviso y AFICS lo incluye en su resumen. No deja gastar más de lo que hay líquido. Los títulos los sigue ajustando solo la Mano Negra. Se cierra en Ajustes.

## En el celular y en la tele

- **Instalarla:** en Android, «Mi cuenta» → «Instalar la bolsa» (o desde el menú del navegador). En iPhone, desde Safari: Compartir → «Agregar a inicio». Abre como una app y guarda los archivos para cargar rápido; los datos siguen necesitando conexión.
- **Avisos:** «Mi cuenta» → «Activar avisos». Avisan cuando sale el noticiero (y a la Mano Negra, cuando llega una jugada) mientras la app está abierta, aunque sea en segundo plano. Con la app cerrada no llegan: eso necesitaría un servidor, y el plan gratis no lo tiene.
- **Noticiero en voz alta:** botón «Escuchar el noticiero». Usa la voz que trae el celular.
- **Modo tele:** botón «Modo tele» en el Mercado (o `#tele` al final de la dirección): índices, cotizaciones, el noticiero rotando y una cinta abajo. La pantalla no se apaga mientras está abierto.

## AFICS, el asistente

AFICS (*Autonomous Financial Intelligence · Classified System*) está en la burbuja de abajo a la derecha y en su pestaña. La primera vez que lo abrís elegís el protocolo: **CONSTRUCTO** (burlón, con licencia dudosa) o **ANALISTA** (frío, analítico, discretamente irónico). Se cambia desde su menú.

- **Para todos:** guía de la app con botones «Llevame ahí», recorrido inicial, lectura de la cuenta, por qué se movió una corpo, calculadora de tiradas (probabilidad exacta de cada resultado con la misma cuenta que usa el juego) que después completa el formulario de la jugada, y avisos: deuda cerca de los cobradores, cobradores, dividendos, órdenes ejecutadas o canceladas, quiebras, salidas a bolsa, jugada aprobada o rechazada, dato de tu fuente.
- **Para la Mano Negra:** resumen de la mesa, «De la partida al juego» (le contás qué pasó en la sesión y propone el evento con intensidad, titular y texto, listo para revisar y agregar), ganchos de aventura y preguntas sobre reglas y ajustes.
- **Ambiente:** si tu hackeo de la semana sale pifia, Netwatch le interviene la línea a AFICS hasta la semana siguiente. Cada tanto pasa un mensaje patrocinado de alguna corpo (es un chiste: nunca cambia números ni consejos).

**Cómo piensa.** Los botones y todos los números (saldo, deuda, probabilidades, fechas) los calcula la app y son exactos. El texto libre va a Gemini por Firebase AI Logic, en el nivel gratis de la API de Gemini Developer (el proyecto sigue en el plan Spark, sin facturación). A Gemini le llega solo lo que ese usuario puede ver: a un jugador nunca le manda la mesa, las jugadas de otros ni las tiradas.

**Límites.** El cupo gratis de Gemini es por proyecto, lo comparten todos, y se renueva a la medianoche del Pacífico (5 o 4 de la mañana en Argentina). AFICS deja 6 segundos entre preguntas y pone un tope de 40 por día a cada jugador (80 a la Mano Negra). Si se agota el cupo o falla la conexión, pasa a **señal débil**: sigue con los botones y las respuestas exactas, sin charla. En el nivel gratis, Google puede usar lo que se le pregunta para mejorar sus productos: no le cuentes cosas privadas.

**App Check.** Firebase aplica la Verificación de aplicaciones a AI Logic a partir del **21 de enero de 2027**. Antes de esa fecha: registrá la app en *App Check* con **reCAPTCHA v3** (la clave secreta va en la consola) y pegá la clave de sitio en `RECAPTCHA_SITE_KEY`, en `backend.js`. Si no, desde ese día AFICS queda en señal débil.

**Dónde guarda.** El protocolo, el cupo del día y un resumen de las últimas charlas, en `gm/afics_<usuario>` (reiniciar el mercado o restaurar un respaldo no lo borra). El historial del chat queda en cada dispositivo. «Borrar memoria» limpia las dos cosas. En `?demo` responde con textos de prueba para no gastar cupo; con `?demo&ia` usa Gemini de verdad.

## Usuarios: `usuarios.txt`

Cada línea es `usuario:contraseña:rol`, con rol `mano` (la Mano Negra, admin) o `jugador`. Las líneas con `#` se ignoran.

```
mano-negra:fuego-1098:mano
chispa:neon-4821:jugador
```

- Para sumar, sacar o cambiar a alguien, editá el archivo en GitHub (lápiz → *Commit changes*). En uno o dos minutos ya vale.
- El usuario puede llevar espacios y tildes (hasta 40 caracteres); al entrar no importan mayúsculas, tildes ni espacios de más. La contraseña no puede llevar `:`.
- Si cambiás la contraseña o el rol de alguien, su sesión se cierra y tiene que volver a entrar.
- **El archivo es público**, como todo el repo. No uses contraseñas que uses en otro lado.

La primera vez que un jugador entra, abre su cuenta con el Ed inicial. La Mano Negra también puede abrírsela desde *Mano Negra → Cuentas* para cargarle Ed y títulos antes de la sesión.

## Dónde viven los datos

En Firestore, en el proyecto de Firebase `bolsa-night-city` (plan Spark, gratis, base en São Paulo):

| Colección | Qué guarda |
|---|---|
| `market/state` | Índices, precios, historial y ajustes del mercado |
| `weeks/wNNNN` | Noticiero publicado de cada semana |
| `gm/draft`, `gm/wNNNN` | Borrador de la semana y ganchos (solo los ve la Mano Negra en la app) |
| `gm/afics_<usuario>` | Protocolo, cupo del día y memoria corta de AFICS |
| `accounts/<usuario>` | Ed, títulos y movimientos de cada jugador |

Cada navegador abre una sesión anónima de Firebase y las reglas (`firestore.rules`, publicadas en la consola) solo dejan leer y escribir esas cuatro colecciones con sesión. Toda la lógica corre en el navegador.

## Límites del plan gratis

Firestore gratis da 50.000 lecturas y 20.000 escrituras por día y 1 GiB guardado. Una mesa de 6 a 10 jugadores usa una fracción mínima. Si algún día se agotara la cuota, la bolsa queda frenada hasta que se renueva, alrededor de las 4 o 5 de la mañana (hora argentina).

## Respaldos

El plan gratis no hace copias automáticas. En *Mano Negra → Ajustes → Respaldo*, **Descargar respaldo** baja un JSON con todo (mercado, noticieros, ganchos y cuentas). **Restaurar un respaldo** reemplaza la base por ese archivo; también aparece cuando la base está vacía. Conviene bajar uno después de cada sesión.

## Probar sin tocar la base real

Agregá `?demo` a la dirección (por ejemplo `https://412302-sosa.github.io/bolsa-night-city/?demo`). El login es el mismo, pero los datos quedan solo en ese navegador.

Para correrla en tu compu: `python3 -m http.server 8000` en esta carpeta y abrí `http://localhost:8000/?demo`. Con `?demo&lag=400` cada lectura y escritura tarda 400 ms, para ver los carteles de carga como con una conexión lenta.

## Archivos

- `index.html`: estructura y estilos.
- `engine.js`: motor del mercado (1d60, fases, corpos, Trauma Team).
- `noticias.js`: noticiero de N54.
- `app.js`: interfaz, login contra `usuarios.txt`, panel de la Mano Negra y respaldos.
- `afics.js`: AFICS, el asistente.
- `backend.js`: conexión con Firebase (config web, sesión anónima, adaptador de Firestore, Gemini por AI Logic y el lugar para la clave de App Check).
- `firestore.rules`: copia de las reglas publicadas en Firebase.
- `sw.js`, `manifest.webmanifest` e `icons/`: lo que hace falta para instalarla en el celular.
