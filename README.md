# Bolsa de Night City

Simulador de bolsa multijugador para Cyberpunk RED. Hay dos bolsas: la Bolsa Arasaka (ARS 500, con Kiji, Taka y Hato cotizando por separado) y la Bolsa Militech (MTI 2000). Cada semana tira 1d60 por bolsa, mueve los precios según un ciclo tipo Wyckoff y arma el noticiero de N54. La Mano Negra tira y edita la semana; los jugadores compran y venden a mercado.

**Página:** https://412302-sosa.github.io/bolsa-night-city/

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
| `accounts/<usuario>` | Ed, títulos y movimientos de cada jugador |

Cada navegador abre una sesión anónima de Firebase y las reglas (`firestore.rules`, publicadas en la consola) solo dejan leer y escribir esas cuatro colecciones con sesión. Toda la lógica corre en el navegador.

## Límites del plan gratis

Firestore gratis da 50.000 lecturas y 20.000 escrituras por día y 1 GiB guardado. Una mesa de 6 a 10 jugadores usa una fracción mínima. Si algún día se agotara la cuota, la bolsa queda frenada hasta que se renueva, alrededor de las 4 o 5 de la mañana (hora argentina).

## Respaldos

El plan gratis no hace copias automáticas. En *Mano Negra → Ajustes → Respaldo*, **Descargar respaldo** baja un JSON con todo (mercado, noticieros, ganchos y cuentas). **Restaurar un respaldo** reemplaza la base por ese archivo; también aparece cuando la base está vacía. Conviene bajar uno después de cada sesión.

## Probar sin tocar la base real

Agregá `?demo` a la dirección (por ejemplo `https://412302-sosa.github.io/bolsa-night-city/?demo`). El login es el mismo, pero los datos quedan solo en ese navegador.

Para correrla en tu compu: `python3 -m http.server 8000` en esta carpeta y abrí `http://localhost:8000/?demo`.

## Archivos

- `index.html`: estructura y estilos.
- `engine.js`: motor del mercado (1d60, fases, corpos, Trauma Team).
- `noticias.js`: noticiero de N54.
- `app.js`: interfaz, login contra `usuarios.txt`, panel de la Mano Negra y respaldos.
- `backend.js`: conexión con Firebase (config web, sesión anónima y adaptador de Firestore).
- `firestore.rules`: copia de las reglas publicadas en Firebase.
