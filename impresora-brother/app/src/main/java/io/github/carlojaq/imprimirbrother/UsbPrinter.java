package io.github.carlojaq.imprimirbrother;

import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;

import java.io.IOException;
import java.io.OutputStream;

/** Abre la interfaz de impresora (clase USB 7) y escribe por su endpoint bulk OUT. */
public final class UsbPrinter {

    public static final int BROTHER_VENDOR_ID = 0x04F9;

    /** Busca una impresora USB conectada; prefiere Brother. */
    public static UsbDevice find(UsbManager mgr) {
        UsbDevice any = null;
        for (UsbDevice d : mgr.getDeviceList().values()) {
            if (printerInterface(d) == null) continue;
            if (d.getVendorId() == BROTHER_VENDOR_ID) return d;
            if (any == null) any = d;
        }
        return any;
    }

    static UsbInterface printerInterface(UsbDevice d) {
        for (int i = 0; i < d.getInterfaceCount(); i++) {
            UsbInterface itf = d.getInterface(i);
            if (itf.getInterfaceClass() == UsbConstants.USB_CLASS_PRINTER && bulkOut(itf) != null) {
                return itf;
            }
        }
        return null;
    }

    static UsbEndpoint bulkOut(UsbInterface itf) {
        for (int e = 0; e < itf.getEndpointCount(); e++) {
            UsbEndpoint ep = itf.getEndpoint(e);
            if (ep.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK
                    && ep.getDirection() == UsbConstants.USB_DIR_OUT) {
                return ep;
            }
        }
        return null;
    }

    public static String describe(UsbDevice d) {
        String name = d.getProductName();
        if (name == null || name.isEmpty()) name = d.getDeviceName();
        return name + String.format(" (%04X:%04X)", d.getVendorId(), d.getProductId());
    }

    /** Flujo de salida hacia la impresora. Cerrarlo libera la interfaz. */
    public static final class Stream extends OutputStream {
        private static final int CHUNK = 16384;
        private static final int TIMEOUT_MS = 10000;
        /** Reintentos ante timeout: la impresora deja de aceptar datos mientras imprime. */
        private static final int MAX_RETRIES = 18;

        private final UsbDeviceConnection conn;
        private final UsbInterface itf;
        private final UsbEndpoint ep;
        private final byte[] buf = new byte[CHUNK];
        private int len = 0;
        private long sent = 0;
        private boolean closed = false;

        public Stream(UsbManager mgr, UsbDevice dev) throws IOException {
            itf = printerInterface(dev);
            if (itf == null) throw new IOException("El dispositivo no tiene interfaz de impresora");
            ep = bulkOut(itf);
            conn = mgr.openDevice(dev);
            if (conn == null) throw new IOException("No se pudo abrir el USB (¿falta permiso?)");
            if (!conn.claimInterface(itf, true)) {
                conn.close();
                throw new IOException("No se pudo tomar la interfaz de impresora");
            }
        }

        public long bytesSent() { return sent; }

        @Override public void write(int b) throws IOException {
            if (len == buf.length) drain();
            buf[len++] = (byte) b;
        }

        @Override public void write(byte[] b, int off, int n) throws IOException {
            while (n > 0) {
                if (len == buf.length) drain();
                int c = Math.min(n, buf.length - len);
                System.arraycopy(b, off, buf, len, c);
                len += c; off += c; n -= c;
            }
        }

        @Override public void flush() throws IOException { drain(); }

        private void drain() throws IOException {
            if (closed) throw new IOException("Conexión cerrada");
            int off = 0, retries = 0;
            while (off < len) {
                int r = conn.bulkTransfer(ep, buf, off, len - off, TIMEOUT_MS);
                if (r > 0) {
                    off += r; sent += r; retries = 0;
                } else if (++retries > MAX_RETRIES) {
                    throw new IOException("La impresora no recibe datos (¿desconectada o con error?)");
                }
            }
            len = 0;
        }

        @Override public void close() throws IOException {
            if (closed) return;
            try {
                drain();
            } finally {
                closed = true;
                conn.releaseInterface(itf);
                conn.close();
            }
        }
    }
}
