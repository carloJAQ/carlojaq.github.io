package io.github.carlojaq.imprimirbrother;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.pdf.PdfRenderer;
import android.media.ExifInterface;
import android.os.ParcelFileDescriptor;

import java.io.Closeable;
import java.io.File;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Algo que se puede imprimir: un PDF, una imagen o la página de prueba. */
public abstract class Documento implements Closeable {

    public abstract int paginas();

    /** Tamaño de la página i, en puntos (1/72 pulgada). */
    public abstract float ancho(int i);
    public abstract float alto(int i);

    /** Margen (puntos) a dejar alrededor al ajustar a la hoja. */
    public float margen() { return 0f; }

    /** Dibuja la página i en la franja (ya pintada de blanco) aplicando m. */
    public abstract void dibujar(int i, Bitmap franja, Matrix m);

    @Override public void close() throws IOException { }

    // ---------------------------------------------------------------- PDF

    public static final class Pdf extends Documento {
        private final ParcelFileDescriptor fd;
        private final PdfRenderer renderer;
        private final float[] w, h;
        private PdfRenderer.Page abierta;
        private int abiertaIdx = -1;

        public Pdf(File archivo) throws IOException {
            fd = ParcelFileDescriptor.open(archivo, ParcelFileDescriptor.MODE_READ_ONLY);
            renderer = new PdfRenderer(fd);
            int n = renderer.getPageCount();
            w = new float[n]; h = new float[n];
            for (int i = 0; i < n; i++) {
                try (PdfRenderer.Page p = renderer.openPage(i)) {
                    w[i] = p.getWidth(); h[i] = p.getHeight();
                }
            }
        }

        @Override public int paginas() { return w.length; }
        @Override public float ancho(int i) { return w[i]; }
        @Override public float alto(int i) { return h[i]; }

        @Override public void dibujar(int i, Bitmap franja, Matrix m) {
            if (abiertaIdx != i) {
                if (abierta != null) abierta.close();
                abierta = renderer.openPage(i);
                abiertaIdx = i;
            }
            abierta.render(franja, null, m, PdfRenderer.Page.RENDER_MODE_FOR_PRINT);
        }

        @Override public void close() throws IOException {
            if (abierta != null) abierta.close();
            renderer.close();
            fd.close();
        }
    }

    // ------------------------------------------------------------- Imagen

    public static final class Imagen extends Documento {
        private final Bitmap bmp;
        private final Paint paint = new Paint(Paint.FILTER_BITMAP_FLAG);

        public Imagen(File archivo) throws IOException {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(archivo.getPath(), o);
            if (o.outWidth <= 0) throw new IOException("No se pudo leer la imagen");
            int sample = 1;
            while (Math.max(o.outWidth, o.outHeight) / sample > 4000) sample *= 2;
            o = new BitmapFactory.Options();
            o.inSampleSize = sample;
            Bitmap b = BitmapFactory.decodeFile(archivo.getPath(), o);
            if (b == null) throw new IOException("No se pudo leer la imagen");

            int rot = 0;
            try {
                int or = new ExifInterface(archivo.getPath()).getAttributeInt(
                        ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                if (or == ExifInterface.ORIENTATION_ROTATE_90) rot = 90;
                else if (or == ExifInterface.ORIENTATION_ROTATE_180) rot = 180;
                else if (or == ExifInterface.ORIENTATION_ROTATE_270) rot = 270;
            } catch (IOException ignored) { }
            if (rot != 0) {
                Matrix r = new Matrix();
                r.postRotate(rot);
                Bitmap rb = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), r, true);
                if (rb != b) b.recycle();
                b = rb;
            }
            bmp = b;
        }

        @Override public int paginas() { return 1; }
        @Override public float ancho(int i) { return bmp.getWidth(); }
        @Override public float alto(int i) { return bmp.getHeight(); }
        @Override public float margen() { return 12f; } // ~4 mm

        @Override public void dibujar(int i, Bitmap franja, Matrix m) {
            new Canvas(franja).drawBitmap(bmp, m, paint);
        }

        @Override public void close() { bmp.recycle(); }
    }

    // ------------------------------------------------------ Página de prueba

    public static final class Prueba extends Documento {
        @Override public int paginas() { return 1; }
        @Override public float ancho(int i) { return 595f; }
        @Override public float alto(int i) { return 842f; }

        @Override public void dibujar(int i, Bitmap franja, Matrix m) {
            Canvas c = new Canvas(franja);
            c.concat(m);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setColor(Color.BLACK);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.5f);
            c.drawRect(28, 28, 567, 814, p);
            p.setStyle(Paint.Style.FILL);
            p.setTextSize(26);
            c.drawText("Página de prueba", 60, 100, p);
            p.setTextSize(14);
            String fecha = new SimpleDateFormat("dd-MM-yyyy HH:mm", Locale.getDefault()).format(new Date());
            c.drawText("Impreso desde Android por USB (codificador brlaser)", 60, 135, p);
            c.drawText(fecha, 60, 158, p);
            p.setTextSize(10);
            c.drawText("Texto pequeño de 10 pt: ABCDEFGHIJKLMNÑOPQRSTUVWXYZ 0123456789", 60, 200, p);
            p.setTextSize(7);
            c.drawText("Texto de 7 pt: abcdefghijklmnñopqrstuvwxyz áéíóú", 60, 220, p);
            // Escala de grises (sirve para ver el modo foto)
            for (int k = 0; k < 10; k++) {
                p.setColor(Color.rgb(k * 28, k * 28, k * 28));
                c.drawRect(60 + k * 47, 260, 60 + (k + 1) * 47, 320, p);
            }
            p.setColor(Color.BLACK);
            p.setStyle(Paint.Style.STROKE);
            for (int k = 0; k < 12; k++) {
                p.setStrokeWidth(0.25f + k * 0.25f);
                c.drawLine(60, 360 + k * 18, 535, 360 + k * 18, p);
            }
            c.drawCircle(297, 680, 90, p);
            c.drawLine(207, 680, 387, 680, p);
            c.drawLine(297, 590, 297, 770, p);
        }
    }
}
