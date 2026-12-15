package dev.reunion.revise;

import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

public final class PackArchive {
    private PackArchive() {
    }

    public record Loaded(JsonNode pack, Map<String, Media> media) {
    }

    public record Media(String filename, String mime, byte[] bytes) {
    }

    public static Loaded read(byte[] raw, String filename, JsonMapper json) {
        if (raw == null || raw.length == 0) {
            throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "fichier vide"));
        }
        if (raw.length > PackValidator.MAX_ZIP_BYTES) {
            throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "fichier trop volumineux"));
        }
        String name = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
        if (name.endsWith(".json") || name.endsWith(".kam.json")) {
            JsonNode pack = json.readTree(new String(raw, StandardCharsets.UTF_8));
            return new Loaded(pack, Map.of());
        }
        if (PackText.looksLikeText(name)) {
            return new Loaded(PackText.parse(name, new String(raw, StandardCharsets.UTF_8), json), Map.of());
        }
        return readZip(raw, json);
    }

    private static Loaded readZip(byte[] raw, JsonMapper json) {
        Map<String, Media> media = new HashMap<>();
        JsonNode pack = null;
        int uncompressed = 0;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(raw))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if (entry.isDirectory()) continue;
                String path = entry.getName().replace('\\', '/');
                if (path.contains("..") || path.startsWith("/") || path.contains(":")) {
                    throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "chemin zip interdit"));
                }
                if (entry.getSize() > PackValidator.MAX_UNCOMPRESSED) {
                    throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "entrée zip trop grande"));
                }
                byte[] bytes = readLimited(zip, PackValidator.MAX_UNCOMPRESSED - uncompressed);
                uncompressed += bytes.length;
                if (uncompressed > PackValidator.MAX_UNCOMPRESSED) {
                    throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "décompression trop volumineuse"));
                }
                String base = path.substring(path.lastIndexOf('/') + 1);
                if (base.equals("pack.json")) {
                    pack = json.readTree(new String(bytes, StandardCharsets.UTF_8));
                } else if (path.startsWith("media/") || path.contains("/media/")) {
                    if (bytes.length > PackValidator.MAX_MEDIA_BYTES) {
                        throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "média trop lourd"));
                    }
                    media.put(base, new Media(base, mime(base), bytes));
                }
            }
        } catch (IOException exception) {
            throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "zip illisible"));
        }
        if (pack == null) throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "pack.json manquant"));
        return new Loaded(pack, media);
    }

    public static byte[] writeZip(JsonNode pack, Map<String, Media> media, JsonMapper json) {
        try (ByteArrayOutputStream buffer = new ByteArrayOutputStream();
             ZipOutputStream zip = new ZipOutputStream(buffer)) {
            zip.putNextEntry(new ZipEntry("pack.json"));
            zip.write(json.writeValueAsBytes(pack));
            zip.closeEntry();
            for (Media file : media.values()) {
                zip.putNextEntry(new ZipEntry("media/" + file.filename()));
                zip.write(file.bytes());
                zip.closeEntry();
            }
            zip.finish();
            return buffer.toByteArray();
        } catch (IOException exception) {
            throw new ApiException(ErrorCode.VALIDATION);
        }
    }

    public static Set<String> names(Map<String, Media> media) {
        return new HashSet<>(media.keySet());
    }

    private static byte[] readLimited(ZipInputStream zip, int limit) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        int total = 0;
        while ((n = zip.read(buf)) >= 0) {
            total += n;
            if (total > limit || total > PackValidator.MAX_MEDIA_BYTES * 2) {
                throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "bombe de décompression"));
            }
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }

    static String mime(String filename) {
        String lower = filename.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "type média interdit"));
    }
}
