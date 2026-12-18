# Imprimir Brother (Android → DCP-1602 por USB)

App Android que imprime en una Brother DCP-1602 (serie DCP-1600, láser "GDI")
conectada al celular con cable USB + adaptador OTG. No usa CUPS ni servidor:

1. Abre el PDF con `PdfRenderer` (o una imagen) y lo dibuja a 600 ppp por franjas.
2. Lo pasa a 1 bit (umbral para texto, o tramado Floyd–Steinberg en "modo foto").
3. Lo codifica con un port a Java de **brlaser** (`BrLaserEncoder.java`), que genera
   los mismos bytes que el filtro original en C++.
4. Lo envía por el endpoint bulk OUT de la interfaz de impresora (USB Host).

## Uso
- Enchufa la impresora: Android ofrece abrir la app (marca "usar siempre").
- "Elegir PDF o imagen", o compartir un PDF desde otra app (WhatsApp, Drive…) hacia "Imprimir Brother".
- "Página de prueba" para el primer intento.

## Compilar
- Android Studio: abrir la carpeta `impresora-brother/` y ejecutar.
- O descargar el APK que genera GitHub Actions ("APK Imprimir Brother", artefacto `ImprimirBrother-apk`).

## Licencia
`BrLaserEncoder.java` deriva de brlaser (Peter De Wachter), GPL v2 o posterior;
por eso la app completa queda bajo GPL v2+.
