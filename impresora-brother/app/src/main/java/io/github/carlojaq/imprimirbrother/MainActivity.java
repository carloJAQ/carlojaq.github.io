package io.github.carlojaq.imprimirbrother;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.database.Cursor;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.view.View;
import android.view.WindowManager;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.Spinner;
import android.widget.TextView;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {

    private static final String ACCION_PERMISO = "io.github.carlojaq.imprimirbrother.PERMISO_USB";
    private static final int PEDIR_ARCHIVO = 1;

    private UsbManager usb;
    private UsbDevice impresora;
    private Documento doc;
    private String nombreDoc;
    private File archivoDoc;
    private boolean imprimiendo = false;
    private boolean imprimirAlTenerPermiso = false;
    private final ExecutorService hilo = Executors.newSingleThreadExecutor();

    private TextView estadoImpresora, txtNombreDoc, estado;
    private EditText paginas, copias;
    private Spinner papel;
    private CheckBox ahorro, tramado;
    private Button btnImprimir, btnElegir, btnPrueba;
    private ProgressBar progreso;

    private final BroadcastReceiver receptor = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            String a = i.getAction();
            if (ACCION_PERMISO.equals(a)) {
                boolean ok = i.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false);
                actualizarImpresora();
                if (ok && imprimirAlTenerPermiso) imprimir();
                else if (!ok) mostrar("Permiso USB rechazado.");
                imprimirAlTenerPermiso = false;
            } else {
                actualizarImpresora();
            }
        }
    };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        setContentView(R.layout.activity_main);
        usb = (UsbManager) getSystemService(USB_SERVICE);

        estadoImpresora = findViewById(R.id.estadoImpresora);
        txtNombreDoc = findViewById(R.id.nombreDoc);
        estado = findViewById(R.id.estado);
        paginas = findViewById(R.id.paginas);
        copias = findViewById(R.id.copias);
        papel = findViewById(R.id.papel);
        ahorro = findViewById(R.id.ahorro);
        tramado = findViewById(R.id.tramado);
        btnImprimir = findViewById(R.id.btnImprimir);
        btnElegir = findViewById(R.id.btnElegir);
        btnPrueba = findViewById(R.id.btnPrueba);
        progreso = findViewById(R.id.progreso);

        papel.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item,
                new String[]{"A4", "Carta"}));

        findViewById(R.id.btnBuscar).setOnClickListener(v -> {
            actualizarImpresora();
            if (impresora != null && !usb.hasPermission(impresora)) pedirPermiso();
        });
        btnElegir.setOnClickListener(v -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/pdf", "image/*"});
            startActivityForResult(i, PEDIR_ARCHIVO);
        });
        btnPrueba.setOnClickListener(v -> usarDocumento(new Documento.Prueba(), "Página de prueba", null));
        btnImprimir.setOnClickListener(v -> imprimir());

        IntentFilter f = new IntentFilter(ACCION_PERMISO);
        f.addAction(UsbManager.ACTION_USB_DEVICE_ATTACHED);
        f.addAction(UsbManager.ACTION_USB_DEVICE_DETACHED);
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(receptor, f, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(receptor, f);
        }

        actualizarImpresora();
        procesarIntent(getIntent());
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        procesarIntent(i);
    }

    @Override protected void onResume() {
        super.onResume();
        actualizarImpresora();
    }

    @Override protected void onDestroy() {
        unregisterReceiver(receptor);
        hilo.shutdown();
        if (doc != null && !imprimiendo) try { doc.close(); } catch (IOException ignored) { }
        super.onDestroy();
    }

    private void procesarIntent(Intent i) {
        if (i == null) return;
        Uri uri = null;
        if (Intent.ACTION_SEND.equals(i.getAction())) {
            uri = i.getParcelableExtra(Intent.EXTRA_STREAM);
        } else if (Intent.ACTION_VIEW.equals(i.getAction())) {
            uri = i.getData();
        }
        if (uri != null) abrirArchivo(uri);
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == PEDIR_ARCHIVO && res == RESULT_OK && data != null && data.getData() != null) {
            abrirArchivo(data.getData());
        }
    }

    // --------------------------------------------------------------- USB

    private void actualizarImpresora() {
        impresora = UsbPrinter.find(usb);
        if (impresora == null) {
            estadoImpresora.setText("No se detecta impresora. Conéctala con el cable USB y un adaptador OTG.");
        } else {
            String p = usb.hasPermission(impresora) ? "" : " — falta permiso (toca Buscar impresora)";
            estadoImpresora.setText("Conectada: " + UsbPrinter.describe(impresora) + p);
        }
    }

    private void pedirPermiso() {
        Intent i = new Intent(ACCION_PERMISO).setPackage(getPackageName());
        int flags = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;
        usb.requestPermission(impresora, PendingIntent.getBroadcast(this, 0, i, flags));
    }

    // ------------------------------------------------------------ Archivo

    private void abrirArchivo(Uri uri) {
        String nombre = nombreDe(uri);
        String tipo = getContentResolver().getType(uri);
        boolean esPdf = "application/pdf".equals(tipo)
                || (tipo == null && nombre.toLowerCase().endsWith(".pdf"));
        mostrar("Abriendo " + nombre + "…");
        hilo.execute(() -> {
            try {
                // Nombre único: el documento anterior puede seguir abierto
                File f = new File(getCacheDir(), "doc-" + System.currentTimeMillis() + (esPdf ? ".pdf" : ".img"));
                try (InputStream in = getContentResolver().openInputStream(uri);
                     OutputStream out = new FileOutputStream(f)) {
                    if (in == null) throw new IOException("No se pudo leer el archivo");
                    byte[] b = new byte[65536];
                    int n;
                    while ((n = in.read(b)) > 0) out.write(b, 0, n);
                }
                Documento d = esPdf ? new Documento.Pdf(f) : new Documento.Imagen(f);
                runOnUiThread(() -> usarDocumento(d, nombre, f));
            } catch (Exception e) {
                runOnUiThread(() -> mostrar("No se pudo abrir: " + e.getMessage()));
            }
        });
    }

    private void usarDocumento(Documento d, String nombre, File archivo) {
        if (imprimiendo) {
            mostrar("Espera a que termine la impresión actual.");
            try { d.close(); } catch (IOException ignored) { }
            if (archivo != null) archivo.delete();
            return;
        }
        if (doc != null) try { doc.close(); } catch (IOException ignored) { }
        if (archivoDoc != null) archivoDoc.delete();
        doc = d;
        archivoDoc = archivo;
        nombreDoc = nombre;
        int n = d.paginas();
        txtNombreDoc.setText(nombre + " (" + n + (n == 1 ? " página)" : " páginas)"));
        mostrar("Listo para imprimir.");
    }

    private String nombreDe(Uri uri) {
        try (Cursor c = getContentResolver().query(uri,
                new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                String s = c.getString(0);
                if (s != null) return s;
            }
        } catch (Exception ignored) { }
        String s = uri.getLastPathSegment();
        return s != null ? s : "documento";
    }

    // ----------------------------------------------------------- Imprimir

    /** Interpreta "1-3,5" (numeración desde 1). Vacío = todas. */
    static List<Integer> rango(String texto, int total) {
        List<Integer> r = new ArrayList<>();
        String t = texto.replace(" ", "");
        if (t.isEmpty()) {
            for (int i = 0; i < total; i++) r.add(i);
            return r;
        }
        for (String parte : t.split(",")) {
            if (parte.isEmpty()) continue;
            String[] ab = parte.split("-", -1);
            int a = ab[0].isEmpty() ? 1 : Integer.parseInt(ab[0]);
            int b = ab.length > 1 ? (ab[1].isEmpty() ? total : Integer.parseInt(ab[1])) : a;
            for (int i = Math.max(1, a); i <= Math.min(total, b); i++) r.add(i - 1);
        }
        return r;
    }

    private void imprimir() {
        if (imprimiendo) return;
        if (doc == null) { mostrar("Primero elige un archivo o la página de prueba."); return; }
        actualizarImpresora();
        if (impresora == null) { mostrar("No hay impresora conectada."); return; }
        if (!usb.hasPermission(impresora)) {
            imprimirAlTenerPermiso = true;
            pedirPermiso();
            return;
        }

        final List<Integer> lista;
        try {
            lista = rango(paginas.getText().toString(), doc.paginas());
        } catch (NumberFormatException e) {
            mostrar("Rango de páginas no válido."); return;
        }
        if (lista.isEmpty()) { mostrar("Ninguna página en ese rango."); return; }

        int nCopias;
        try { nCopias = Math.max(1, Math.min(99, Integer.parseInt(copias.getText().toString()))); }
        catch (NumberFormatException e) { nCopias = 1; }

        final Rasterizador.Papel hoja = papel.getSelectedItemPosition() == 1
                ? Rasterizador.Papel.CARTA : Rasterizador.Papel.A4;
        final BrLaserEncoder.PageParams pp = new BrLaserEncoder.PageParams();
        pp.copies = nCopias;
        pp.economode = ahorro.isChecked();
        pp.paperSize = hoja.pjl;
        final boolean foto = tramado.isChecked();
        final Documento d = doc;
        final UsbDevice dev = impresora;
        final String titulo = nombreDoc;

        ocupado(true);
        progreso.setMax(lista.size());
        progreso.setProgress(0);
        hilo.execute(() -> {
            String fin;
            try (UsbPrinter.Stream out = new UsbPrinter.Stream(usb, dev)) {
                BrLaserEncoder enc = new BrLaserEncoder(out, titulo);
                for (int k = 0; k < lista.size(); k++) {
                    final int n = k;
                    runOnUiThread(() -> mostrar("Enviando página " + (lista.get(n) + 1)
                            + " (" + (n + 1) + " de " + lista.size() + ")…"));
                    Rasterizador r = new Rasterizador(d, lista.get(k), hoja, foto);
                    try {
                        enc.encodePage(pp, r.lineas(), hoja.bytesPorLinea(), r);
                    } finally {
                        r.liberar();
                    }
                    runOnUiThread(() -> progreso.setProgress(n + 1));
                }
                enc.finish();
                fin = "Listo: " + lista.size() + (lista.size() == 1 ? " página enviada" : " páginas enviadas")
                        + " (" + (out.bytesSent() / 1024) + " KB).";
            } catch (Throwable e) {
                fin = "Error: " + e.getMessage();
            }
            final String msg = fin;
            runOnUiThread(() -> { ocupado(false); mostrar(msg); });
        });
    }

    private void ocupado(boolean si) {
        imprimiendo = si;
        btnImprimir.setEnabled(!si);
        btnElegir.setEnabled(!si);
        btnPrueba.setEnabled(!si);
        progreso.setVisibility(si ? View.VISIBLE : View.GONE);
        if (si) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void mostrar(String s) { estado.setText(s); }
}
