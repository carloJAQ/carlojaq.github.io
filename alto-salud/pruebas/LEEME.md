# Pruebas de Salud Alto (sin auto)

Simulan el Ediag Elite BLE en Chrome (Playwright) para probar la app sin ir al auto.

## Archivos

- `ediag-simulado.js`: un Ediag/ELM327 falso. Reemplaza `navigator.bluetooth`, contesta los comandos AT, `2100`, `03`, `1800FF00`, `ATRV`, con cabeceras `7E8` y tramas ISO-TP reales (10 LL, 21..2F, 20, relleno 55). Respeta el flow control: con `ATFCSD300600` manda solo 6 tramas de continuación; con `ATFCSD300F00` manda 15 (el bloque completo, porque el block size es 0x0F). Las notificaciones salen en trozos de 20 bytes, con 60–120 ms de latencia (~4 lecturas/s, como el auto). Los bytes salen del motor simulado de la página (`demoSim`).
- `correr.js`: los escenarios con PASA/FALLA.
- `navegar.js`: la pantalla Navegar (mapa real, rumbo con giroscopio + GPS, el Alto encima, las tres formas de las vueltas). Levanta su propio servidor: el mapa es un módulo ESM y no carga abriendo el archivo directo.
- `inicio.js`: la pantalla Inicio (los recuadros, el mapa chico, los códigos guardados, qué se muestra sin escáner).
- `sonidos.js`: los sonidos de motor (cada motor sano y en su nota, el pedal de prueba y el seguimiento de las lecturas del escáner).
- `terreno.js`: el suelo del mapa de Viajes (pasto, ripio, asfalto, agua, árboles fuera de la calle, sombras, noche, satélite, si falta el archivo y cuánto demora en dibujar). Necesita internet.
- `paisaje.js`: la cámara Paisaje 3D (calles y ripio del mapa, árboles fuera de la calle, sol, noche, polvo, volver a Inicio y el plan B si el teléfono no puede). Usa el mapa de verdad: necesita internet.
- `ubicacion.js`: el permiso de ubicación, elegir el punto a mano, la ubicación aproximada, que el mapa vaya liviano y la cámara (botones y dos dedos). Levanta su propio servidor.
- `manejar.js`: el Alto en 3D de la pantalla Manejar y el clima (servicio simulado). Con `--capturas=carpeta` guarda PNG.
- `rendimiento.js`: mide cuánto cuesta cada lectura con la CPU 6 veces más lenta (como un teléfono barato) y la memoria tras 30 min y 4 h.

## Cómo se usa

Desde la carpeta `alto-salud`:

```
node pruebas/correr.js                 # todo (~40 s)
node pruebas/correr.js --solo=principal,noData
node pruebas/correr.js --capturas      # guarda PNG en pruebas/
node pruebas/correr.js --pagina=/ruta/otra-copia.html
node pruebas/navegar.js                # la pantalla Navegar
node pruebas/inicio.js                 # la pantalla Inicio
node pruebas/sonidos.js                # los sonidos de motor
node pruebas/ubicacion.js              # permiso y ubicación en el Mapa
node pruebas/manejar.js                # el 3D y el clima
node pruebas/rendimiento.js [--cpu=6] [--sin4h] [--pagina=...]
```

Si algo falla, el código de salida es 1.

Escenarios: `principal` (conexión e init, lecturas y tasa, lectura larga con combustible, códigos de falla, 0-100 comparado con el simulador, pestañas Salud y Bytes), `noData` (motor apagado), `diag` y `diagInicio` ("Tip: Diag mode"), `cortaBLE` (se corta el GATT), `perdida` (se pierde una notificación), `basura` (bytes binarios), `salto` (falta una trama ISO-TP), `lenta` (la respuesta llega después del timeout), `cuelgaLargo` (el Ediag no contesta la lectura larga), `demo`. Al final se revisa que la página no haya tirado ninguna excepción.

## Controlar el Ediag falso desde una prueba

```js
await page.addInitScript({ content: fs.readFileSync('pruebas/ediag-simulado.js', 'utf8') });
// ...
await page.evaluate(() => { __ediag.falla.noData = true; });      // motor apagado
await page.evaluate(() => __ediag.cortarBLE(800));                // corte de Bluetooth
await page.evaluate(() => __ediag.desenchufar(10000));            // desenchufar 10 s (borra el Diag mode)
await page.evaluate(() => { __ediag.sim.pedido = '0100'; __ediag.quieto = false; });  // el auto acelera
```

Las demás fallas están en `__ediag.falla`: `diag`, `perder` + `perderTrozo` (−1 = el trozo que trae `>`), `basura` (+ `basuraSoloLargo`), `saltoSec`, `lenta` + `lentaMs` (+ `lentaSoloLargo`) y `cuelgaLargo`. Los comandos recibidos quedan en `__ediag.log`. `__ediag.enviados` guarda lo que se mandó, para detectar si la app aceptó datos corridos.

## casas/

Edificios detectados en fotos satelitales, para que el mapa muestre las casas que OpenStreetMap no tiene. Salen de Overture Maps 2026-12-16.0 (Google Open Buildings y Microsoft ML Buildings, licencia ODbL), entre las latitudes −41,6 y −39,6 y las longitudes −73,9 y −72,2. Un archivo por cada 0,1° (`lon×10_lat×10.bin`): `CASAS001` y 8 bytes por casa: x y (0,1°/65536), largo y ancho ((v/255)²·160 m), giro (180°/256) y uno libre. La altura no viene en los datos.

## Sonido: de dónde sale el atraso (medido el 29-12-2026)

- Con el registro real del auto (22.810 lecturas) el escáner entrega un dato cada 160 ms. La ECU no acepta el modo 01, así que no se puede pedir sólo rpm y mariposa: ese es el límite de verdad.
- Seguir la mitad de la tendencia es lo que mejor predice la rpm siguiente; más que eso aumenta el error. La inyección y la admisión no anticipan mejor. No subir ese factor "para que se sienta más rápido".
- Con el sonido encendido la app usa `2100 7` y `ATS0` si el escáner los acepta, y deja la batería y la lectura larga para cuando el motor va parejo.
- `motores.js` recibe `{ med, edad, sal, dt }`: cuándo midió el motor, cuánto tarda el parlante y cada cuánto llega un dato.

- `conexion.js`: conectar cuando el escáner enlaza y no contesta, dos toques seguidos, y cuando nunca contesta.
