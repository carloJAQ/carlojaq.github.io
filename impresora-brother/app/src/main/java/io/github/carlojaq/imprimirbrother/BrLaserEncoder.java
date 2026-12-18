// Port a Java del codificador de brlaser (https://github.com/pdewacht/brlaser)
//
// Copyright 2013 Peter De Wachter (brlaser original, C++)
// Port a Java para uso con USB Host de Android.
//
// Este programa es software libre: puede redistribuirse y/o modificarse
// bajo los términos de la GNU General Public License publicada por la
// Free Software Foundation, versión 2 o (a su elección) posterior.
// Se distribuye SIN NINGUNA GARANTÍA. Ver <http://www.gnu.org/licenses/>.

package io.github.carlojaq.imprimirbrother;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Genera el flujo PJL/PCL que entienden las láser Brother "GDI" (DCP-1510,
 * DCP-1600, HL-1110, etc.) a partir de líneas de 1 bit por píxel
 * (bit 1 = negro, el bit más significativo es el píxel de la izquierda).
 * Es una traducción línea a línea de job.cc, line.cc y block.h de brlaser.
 */
public final class BrLaserEncoder {

    /** Parámetros de página (page_params en brlaser). */
    public static final class PageParams {
        public int copies = 1;
        public int resolution = 600;
        public boolean duplex = false;
        public boolean economode = false;
        public String sourceTray = "AUTO";
        public String mediaType = "PLAIN";
        public String paperSize = "A4";

        @Override public boolean equals(Object o) {
            if (!(o instanceof PageParams)) return false;
            PageParams p = (PageParams) o;
            return copies == p.copies && resolution == p.resolution
                    && duplex == p.duplex && economode == p.economode
                    && sourceTray.equals(p.sourceTray)
                    && mediaType.equals(p.mediaType)
                    && paperSize.equals(p.paperSize);
        }

        @Override public int hashCode() {
            return Objects.hash(copies, resolution, duplex, economode,
                    sourceTray, mediaType, paperSize);
        }

        PageParams copy() {
            PageParams p = new PageParams();
            p.copies = copies; p.resolution = resolution; p.duplex = duplex;
            p.economode = economode; p.sourceTray = sourceTray;
            p.mediaType = mediaType; p.paperSize = paperSize;
            return p;
        }
    }

    /** Entrega la siguiente línea de la página; false si no hay más. */
    public interface LineSource {
        boolean nextLine(byte[] buf) throws IOException;
    }

    private final OutputStream out;
    private final String jobName;
    private PageParams pageParams = null;
    private int pages = 0;

    public BrLaserEncoder(OutputStream out, String jobName) {
        this.out = out;
        StringBuilder sb = new StringBuilder();
        for (char c : jobName.toCharArray()) {
            sb.append((c < 32 || c >= 127 || c == '"' || c == '\\') ? ' ' : c);
        }
        String n = sb.toString().trim();
        if (n.isEmpty()) n = "brlaser";
        if (n.length() > 79) n = n.substring(0, 79);
        this.jobName = n;
    }

    public int pages() { return pages; }

    private void print(String s) throws IOException {
        out.write(s.getBytes(StandardCharsets.ISO_8859_1));
    }

    private void beginJob() throws IOException {
        out.write(new byte[128]);
        print("\033%-12345X@PJL\n");
        print("@PJL JOB NAME=\"" + jobName + "\"\n");
    }

    /** Cierra el trabajo (equivale al destructor de job en brlaser). */
    public void finish() throws IOException {
        if (pages != 0) {
            print("\033%-12345X@PJL\n");
            print("@PJL EOJ NAME=\"" + jobName + "\"\n");
            print("\033%-12345X\n");
        }
        out.flush();
    }

    private void writePageHeader() throws IOException {
        PageParams p = pageParams;
        print("\033%-12345X@PJL\n");
        if (p.resolution != 1200) {
            print("@PJL SET RAS1200MODE = FALSE\n");
            print("@PJL SET RESOLUTION = " + p.resolution + "\n");
        } else {
            print("@PJL SET RAS1200MODE = TRUE\n");
            print("@PJL SET RESOLUTION = 600\n");
        }
        print("@PJL SET ECONOMODE = " + (p.economode ? "ON" : "OFF") + "\n");
        print("@PJL SET SOURCETRAY = " + p.sourceTray + "\n");
        print("@PJL SET MEDIATYPE = " + p.mediaType + "\n");
        print("@PJL SET PAPER = " + p.paperSize + "\n");
        print("@PJL SET PAGEPROTECT = AUTO\n");
        print("@PJL SET ORIENTATION = PORTRAIT\n");
        print("@PJL ENTER LANGUAGE = PCL\n");
        print("\033E");
        print("\033&l" + Math.max(1, p.copies) + "X");
        if (p.duplex) print("\033&l2S");
    }

    public void encodePage(PageParams params, int lines, int lineSize,
                           LineSource source) throws IOException {
        if (pages == 0) beginJob();
        ++pages;

        if (!params.equals(pageParams)) {
            pageParams = params.copy();
            writePageHeader();
        }

        byte[] line = new byte[lineSize];
        byte[] reference = new byte[lineSize];
        Block block = new Block();

        if (!source.nextLine(line)) return;
        block.addLine(encodeLine(line));
        byte[] t = line; line = reference; reference = t;

        print("\033*b1030m");

        final int linesPerBand = 64;
        for (int i = 1; i < lines && source.nextLine(line); ++i) {
            ByteVec encoded;
            if (i % linesPerBand == 0) {
                block.flush(out);
                encoded = encodeLine(line);
            } else {
                encoded = encodeLine(line, reference);
                if (!block.lineFits(encoded.size)) {
                    block.flush(out);
                    encoded = encodeLine(line);
                }
            }
            block.addLine(encoded);
            t = line; line = reference; reference = t;
        }

        block.flush(out);
        print("1030M\f");
        out.flush();
    }

    // ------------------------------------------------------------ block.h

    private static final class Block {
        private static final int MAX_BLOCK_SIZE = 16350;
        private final List<ByteVec> lines = new ArrayList<>();
        private int lineBytes = 0;

        boolean lineFits(int size) { return lineBytes + size < MAX_BLOCK_SIZE; }

        void addLine(ByteVec l) {
            lineBytes += l.size;
            lines.add(l);
        }

        void flush(OutputStream f) throws IOException {
            if (lineBytes != 0) {
                f.write((Integer.toString(lineBytes + 2) + "w")
                        .getBytes(StandardCharsets.ISO_8859_1));
                f.write(0);
                f.write(lines.size() & 0xFF);
                for (ByteVec l : lines) f.write(l.data, 0, l.size);
                lineBytes = 0;
                lines.clear();
            }
        }
    }

    // ------------------------------------------------------------ line.cc

    static final class ByteVec {
        byte[] data;
        int size;
        ByteVec(int cap) { data = new byte[Math.max(cap, 1)]; }
        void push(int v) {
            if (size == data.length) data = java.util.Arrays.copyOf(data, data.length * 2);
            data[size++] = (byte) v;
        }
        void pushAll(byte[] src, int from, int to) {
            for (int i = from; i < to; i++) push(src[i]);
        }
        byte[] toArray() { return java.util.Arrays.copyOf(data, size); }
    }

    private static void writeOverflow(int value, ByteVec out) {
        if (value >= 0) {
            if (value < 255) {
                out.push(value);
            } else {
                for (int i = 0; i < value / 255; i++) out.push(255);
                out.push(value % 255);
            }
        }
    }

    private static void writeSubstitute(int offset, byte[] src, int first, int last, ByteVec out) {
        final int offsetMax = 15, countMax = 7;
        int count = last - first - 1;
        int offsetLow = Math.min(offset, offsetMax);
        int countLow = Math.min(count, countMax);
        out.push((offsetLow << 3) | countLow);
        writeOverflow(offset - offsetMax, out);
        writeOverflow(count - countMax, out);
        out.pushAll(src, first, last);
    }

    private static void writeRepeat(int offset, int count, int value, ByteVec out) {
        final int offsetMax = 3, countMax = 31;
        count -= 2;
        int offsetLow = Math.min(offset, offsetMax);
        int countLow = Math.min(count, countMax);
        out.push(128 | (offsetLow << 5) | countLow);
        writeOverflow(offset - offsetMax, out);
        writeOverflow(count - countMax, out);
        out.push(value & 0xFF);
    }

    private static boolean allZeros(byte[] b) {
        for (byte x : b) if (x != 0) return false;
        return true;
    }

    private static int substituteLength(byte[] l, int first1, int last1, byte[] r, int first2) {
        if (first1 != last1) {
            int it1 = first1, it2 = first2;
            int next1 = first1 + 1, next2 = first2 + 1;
            int prev1 = first1;
            while (next1 != last1) {
                if (l[it1] == r[it2] && l[next1] == r[next2]) return it1 - first1;
                if (l[it1] == l[next1] && l[it1] == l[prev1]) return prev1 - first1;
                prev1 = it1;
                it1 = next1; it2 = next2;
                ++next1; ++next2;
            }
        }
        return last1 - first1;
    }

    private static int repeatLength(byte[] l, int first, int last) {
        if (first == last) return 0;
        byte k = l[first];
        int i = first + 1;
        while (i < last && l[i] == k) i++;
        return i - first;
    }

    static ByteVec encodeLine(byte[] line, byte[] reference) {
        if (allZeros(line)) {
            ByteVec v = new ByteVec(1); v.push(0xFF); return v;
        }
        ByteVec output = new ByteVec(line.length + 16);
        output.push(0);

        final int maxEdits = 254;
        int numEdits = 0;

        int lineEnd = line.length;
        while (lineEnd > 0 && line[lineEnd - 1] == reference[lineEnd - 1]) lineEnd--;

        int li = 0;
        while (true) {
            int offset = 0;
            while (li < lineEnd && line[li] == reference[li]) { li++; offset++; }
            if (li == lineEnd) break;

            if (++numEdits == maxEdits) {
                writeSubstitute(offset, line, li, lineEnd, output);
                break;
            }

            int s = substituteLength(line, li, lineEnd, reference, li);
            if (s > 0) {
                writeSubstitute(offset, line, li, li + s, output);
                li += s;
            } else {
                int r = repeatLength(line, li, lineEnd);
                writeRepeat(offset, r, line[li], output);
                li += r;
            }
        }
        output.data[0] = (byte) numEdits;
        return output;
    }

    static ByteVec encodeLine(byte[] line) {
        if (allZeros(line)) {
            ByteVec v = new ByteVec(1); v.push(0xFF); return v;
        }
        ByteVec buf = new ByteVec(line.length + 16);
        buf.push(1);
        writeSubstitute(0, line, 0, line.length, buf);
        return buf;
    }
}
