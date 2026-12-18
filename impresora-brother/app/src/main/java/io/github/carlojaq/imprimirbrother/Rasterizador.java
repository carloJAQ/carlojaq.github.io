package io.github.carlojaq.imprimirbrother;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Matrix;

/**
 * Convierte una página de un Documento en líneas de 1 bit a 600 ppp,
 * dibujándola por franjas para no ocupar cientos de MB de memoria.
 */
public final class Rasterizador implements BrLaserEncoder.LineSource {

    public static final int PPP = 600;
    private static final int ALTO_FRANJA = 256;

    /** Tamaños de papel: nombre PJL y medidas en puntos (como CUPS). */
    public enum Papel {
        A4("A4", 595, 842), CARTA("LETTER", 612, 792);
        public final String pjl; public final int wPt, hPt;
        Papel(String pjl, int w, int h) { this.pjl = pjl; wPt = w; hPt = h; }
        public int anchoPx() { return wPt * PPP / 72; }
        public int altoPx() { return hPt * PPP / 72; }
        public int bytesPorLinea() { return (anchoPx() + 7) / 8; }
    }

    private final Documento doc;
    private final int pagina;
    private final int w, h;
    private final boolean tramado;
    private final Bitmap franja;
    private final int[] pix;
    private final Matrix base = new Matrix();

    private int y = 0;           // próxima línea a entregar
    private int franjaY0 = -1;   // primera línea de la franja cargada
    // Error difundido (Floyd–Steinberg) para la línea actual y la siguiente
    private int[] errAct, errSig;

    public Rasterizador(Documento doc, int pagina, Papel papel, boolean tramado) {
        this.doc = doc;
        this.pagina = pagina;
        this.w = papel.anchoPx();
        this.h = papel.altoPx();
        this.tramado = tramado;
        franja = Bitmap.createBitmap(w, ALTO_FRANJA, Bitmap.Config.ARGB_8888);
        pix = new int[w * ALTO_FRANJA];
        if (tramado) { errAct = new int[w + 2]; errSig = new int[w + 2]; }
        calcularMatriz();
    }

    public int lineas() { return h; }

    /** Ajusta la página a la hoja, centrada, girándola si viene apaisada. */
    private void calcularMatriz() {
        float pw = doc.ancho(pagina), ph = doc.alto(pagina);
        boolean girar = pw > ph;
        float cw = girar ? ph : pw, ch = girar ? pw : ph;
        if (girar) {
            base.postRotate(90);
            base.postTranslate(ph, 0);
        }
        float margenPx = doc.margen() * PPP / 72f;
        float s = Math.min((w - 2 * margenPx) / cw, (h - 2 * margenPx) / ch);
        // Un PDF del mismo tamaño que la hoja queda a escala 1:1 exacta.
        float exacta = PPP / 72f;
        if (Math.abs(s - exacta) / exacta < 0.01f) s = exacta;
        base.postScale(s, s);
        base.postTranslate((w - cw * s) / 2f, (h - ch * s) / 2f);
    }

    private void cargarFranja(int y0) {
        franja.eraseColor(Color.WHITE);
        Matrix m = new Matrix(base);
        m.postTranslate(0, -y0);
        doc.dibujar(pagina, franja, m);
        franja.getPixels(pix, 0, w, 0, 0, w, ALTO_FRANJA);
        franjaY0 = y0;
    }

    @Override public boolean nextLine(byte[] buf) {
        if (y >= h) return false;
        if (franjaY0 < 0 || y >= franjaY0 + ALTO_FRANJA) cargarFranja(y);
        int fila = (y - franjaY0) * w;
        java.util.Arrays.fill(buf, (byte) 0);

        if (!tramado) {
            for (int x = 0; x < w; x++) {
                if (gris(pix[fila + x]) < 128) buf[x >> 3] |= (byte) (0x80 >> (x & 7));
            }
        } else {
            int[] t = errAct; errAct = errSig; errSig = t;
            java.util.Arrays.fill(errSig, 0);
            for (int x = 0; x < w; x++) {
                int v = gris(pix[fila + x]) + errAct[x + 1] / 16;
                int salida = v < 128 ? 0 : 255;
                if (salida == 0) buf[x >> 3] |= (byte) (0x80 >> (x & 7));
                int e = v - salida;
                errAct[x + 2] += e * 7;
                errSig[x] += e * 3;
                errSig[x + 1] += e * 5;
                errSig[x + 2] += e;
            }
        }
        y++;
        return true;
    }

    private static int gris(int c) {
        int a = c >>> 24;
        int r = (c >> 16) & 0xFF, g = (c >> 8) & 0xFF, b = c & 0xFF;
        int l = (r * 299 + g * 587 + b * 114) / 1000;
        // Píxeles transparentes cuentan como blanco
        return (l * a + 255 * (255 - a)) / 255;
    }

    public void liberar() { franja.recycle(); }
}
