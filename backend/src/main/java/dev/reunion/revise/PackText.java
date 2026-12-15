package dev.reunion.revise;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class PackText {
    private PackText() {
    }

    public static boolean looksLikeText(String filename) {
        String name = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
        return name.endsWith(".txt") || name.endsWith(".aiken") || name.endsWith(".gift")
                || name.endsWith(".md") || name.endsWith(".csv") || name.endsWith(".gift.txt")
                || name.endsWith(".aiken.txt") || name.endsWith(".kam.md");
    }

    public static JsonNode parse(String filename, String text, JsonMapper json) {
        String kind = kind(filename, text);
        String slug = slug(filename == null ? "import" : filename.replaceAll("\\.[^.]+$", ""));
        List<ObjectNode> items = switch (kind) {
            case "csv" -> csv(text, json);
            case "gift" -> gift(text, json);
            case "kam-md" -> kamMd(text, json);
            default -> aiken(text, json);
        };
        ObjectNode pack = json.createObjectNode();
        pack.put("format", "kam-pack");
        pack.put("schemaVersion", 1);
        ObjectNode matiere = pack.putObject("matiere");
        matiere.put("id", slug);
        matiere.put("titre", slug);
        matiere.put("langue", "fr");
        matiere.put("description", "Import " + kind);
        ArrayNode themes = pack.putArray("themes");
        ObjectNode theme = themes.addObject();
        theme.put("id", "import");
        theme.put("titre", "Import");
        theme.putNull("parent");
        theme.put("poids", 100);
        ArrayNode sources = pack.putArray("sources");
        ObjectNode source = sources.addObject();
        source.put("id", kind);
        source.put("categorie", "cours");
        source.put("titre", kind);
        ArrayNode ordre = source.putArray("ordre_officiel");
        ArrayNode formats = pack.putArray("formats_examen");
        ObjectNode format = formats.addObject();
        format.put("id", "sn");
        format.put("titre", "SN");
        format.put("questions", Math.min(20, Math.max(1, items.size())));
        format.put("minutes", 30);
        format.put("tirage", "poids");
        ArrayNode types = format.putArray("types");
        Set<String> seen = new LinkedHashSet<>();
        ObjectNode bareme = pack.putObject("bareme");
        bareme.put("bonne", 0.5);
        bareme.put("mauvaise", -1);
        bareme.put("absente", 0);
        pack.putArray("fiches");
        pack.putArray("glossaire");
        ArrayNode out = pack.putArray("items");
        for (ObjectNode item : items) {
            out.add(item);
            ordre.add(item.path("id").asString());
            seen.add(item.path("type").asString());
        }
        for (String type : seen) types.add(type);
        return pack;
    }

    private static String kind(String filename, String text) {
        String name = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
        if (name.endsWith(".csv")) return "csv";
        if (name.contains("gift")) return "gift";
        if (name.contains("aiken")) return "aiken";
        if (name.endsWith(".md")) return "kam-md";
        if (text.contains("{=") || text.contains("{~")) return "gift";
        if (Pattern.compile("(?m)^ANSWER:\\s*[A-Z]").matcher(text).find()) return "aiken";
        if (text.startsWith("---") || Pattern.compile("(?m)^##\\s+").matcher(text).find()) return "kam-md";
        return "aiken";
    }

    private static List<ObjectNode> aiken(String text, JsonMapper json) {
        List<ObjectNode> items = new ArrayList<>();
        int n = 1;
        for (String block : text.replace("\r\n", "\n").split("\n{2,}")) {
            List<String> lines = new ArrayList<>();
            for (String line : block.split("\n")) {
                if (!line.isBlank()) lines.add(line.trim());
            }
            String answer = lines.stream().filter(l -> l.toUpperCase(Locale.ROOT).startsWith("ANSWER:")).findFirst().orElse(null);
            if (answer == null) continue;
            char letter = answer.replaceAll("(?i)^ANSWER:\\s*", "").trim().charAt(0);
            List<String> choices = lines.stream().filter(l -> l.matches("^[A-Z]\\.\\s.*")).toList();
            String stem = String.join(" ", lines.stream()
                    .filter(l -> !l.matches("^[A-Z]\\.\\s.*") && !l.toUpperCase(Locale.ROOT).startsWith("ANSWER:"))
                    .toList());
            int index = letter - 'A';
            if (stem.isBlank() || choices.size() < 2 || index < 0 || index >= choices.size()) continue;
            ObjectNode item = base(json, "aiken-" + String.format("%03d", n), "qcm", stem);
            ArrayNode choix = item.putArray("choix");
            for (String choice : choices) choix.add(choice.replaceFirst("^[A-Z]\\.\\s", ""));
            item.putArray("reponses").add(index);
            items.add(item);
            n += 1;
        }
        return items;
    }

    private static List<ObjectNode> gift(String text, JsonMapper json) {
        List<ObjectNode> items = new ArrayList<>();
        int n = 1;
        Pattern titled = Pattern.compile("::([^:]+)::\\s*([\\s\\S]*?)\\{([\\s\\S]*?)\\}");
        Pattern plain = Pattern.compile("([\\s\\S]*?)\\{([\\s\\S]*?)\\}");
        for (String chunk : text.replace("\r\n", "\n").split("\n{2,}")) {
            Matcher titledMatch = titled.matcher(chunk);
            String title;
            String stem;
            String inner;
            if (titledMatch.find()) {
                title = titledMatch.group(1).trim();
                stem = titledMatch.group(2).trim();
                inner = titledMatch.group(3).trim();
            } else {
                Matcher m = plain.matcher(chunk);
                if (!m.find()) continue;
                title = "gift-" + n;
                stem = m.group(1).trim();
                inner = m.group(2).trim();
            }
            if (inner.matches("(?i)T|TRUE|F|FALSE")) {
                ObjectNode item = base(json, slug(title), "vrai_faux", stem);
                item.put("reponse", inner.toUpperCase(Locale.ROOT).startsWith("T"));
                items.add(item);
                n += 1;
                continue;
            }
            List<String> choix = new ArrayList<>();
            List<Integer> answers = new ArrayList<>();
            for (String part : inner.split("(?=[=~])")) {
                String bit = part.trim();
                if (bit.startsWith("=")) {
                    answers.add(choix.size());
                    choix.add(bit.substring(1).trim());
                } else if (bit.startsWith("~")) {
                    choix.add(bit.substring(1).trim());
                }
            }
            if (stem.isBlank() || choix.size() < 2 || answers.isEmpty()) continue;
            ObjectNode item = base(json, slug(title), "qcm", stem);
            ArrayNode arr = item.putArray("choix");
            for (String c : choix) arr.add(c);
            ArrayNode resp = item.putArray("reponses");
            for (int a : answers) resp.add(a);
            items.add(item);
            n += 1;
        }
        return items;
    }

    private static List<ObjectNode> kamMd(String text, JsonMapper json) {
        List<ObjectNode> items = new ArrayList<>();
        String[] sections = text.replace("\r\n", "\n").split("(?m)^##\\s+");
        for (int s = 1; s < sections.length; s++) {
            String[] lines = sections[s].split("\n");
            String id = slug(lines[0]);
            String type = "qcm";
            String stem = "";
            String verso = "";
            String vf = "";
            List<String> choix = new ArrayList<>();
            List<Integer> answers = new ArrayList<>();
            StringBuilder enonce = new StringBuilder();
            for (int i = 1; i < lines.length; i++) {
                String line = lines[i];
                if (line.startsWith("type:")) type = line.substring(5).trim();
                else if (line.startsWith("enonce:")) enonce.append(line.substring(7).trim()).append('\n');
                else if (line.startsWith("verso:")) verso = line.substring(6).trim();
                else if (line.startsWith("reponse:")) vf = line.substring(8).trim();
                else if (line.matches("^- \\[[xX ]\\]\\s+.*")) {
                    boolean ok = line.matches("^- \\[[xX]\\]\\s+.*");
                    String label = line.replaceFirst("^- \\[[xX ]\\]\\s+", "");
                    if (ok) answers.add(choix.size());
                    choix.add(label);
                } else if (!line.isBlank() && !line.contains(":")) {
                    enonce.append(line).append('\n');
                }
            }
            stem = enonce.toString().trim();
            if ("qcm".equals(type) && choix.size() >= 2) {
                ObjectNode item = base(json, id, "qcm", stem);
                ArrayNode arr = item.putArray("choix");
                for (String c : choix) arr.add(c);
                ArrayNode resp = item.putArray("reponses");
                for (int a : answers) resp.add(a);
                items.add(item);
            } else if ("vrai_faux".equals(type)) {
                ObjectNode item = base(json, id, "vrai_faux", stem);
                item.put("reponse", vf.matches("(?i)true|vrai|oui"));
                items.add(item);
            } else if ("flashcard".equals(type)) {
                ObjectNode item = json.createObjectNode();
                item.put("id", id);
                item.put("type", "flashcard");
                item.put("theme", "import");
                item.put("recto", stem);
                item.put("verso", verso);
                items.add(item);
            }
        }
        return items;
    }

    private static List<ObjectNode> csv(String text, JsonMapper json) {
        List<ObjectNode> items = new ArrayList<>();
        String[] lines = text.replace("\r\n", "\n").split("\n");
        int start = lines.length > 0 && lines[0].toLowerCase(Locale.ROOT).matches(".*(recto|front|question).*") ? 1 : 0;
        for (int i = start; i < lines.length; i++) {
            if (lines[i].isBlank()) continue;
            List<String> cols = splitCsv(lines[i]);
            if (cols.size() < 2) continue;
            ObjectNode item = json.createObjectNode();
            item.put("id", "card-" + String.format("%03d", i));
            item.put("type", "flashcard");
            item.put("theme", "import");
            item.put("recto", cols.get(0));
            item.put("verso", cols.get(1));
            items.add(item);
        }
        return items;
    }

    private static ObjectNode base(JsonMapper json, String id, String type, String stem) {
        ObjectNode item = json.createObjectNode();
        item.put("id", id.isBlank() ? type + "-x" : id);
        item.put("type", type);
        item.put("theme", "import");
        item.put("enonce", stem);
        ObjectNode corrige = item.putObject("corrige");
        corrige.put("statut", "etabli");
        corrige.put("justification", "import texte");
        return item;
    }

    private static String slug(String value) {
        String folded = java.text.Normalizer.normalize(value == null ? "" : value, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (folded.length() > 80) folded = folded.substring(0, 80);
        return folded.isBlank() ? "import" : folded;
    }

    private static List<String> splitCsv(String line) {
        List<String> out = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean q = false;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (ch == '"') {
                q = !q;
                continue;
            }
            if (ch == ',' && !q) {
                out.add(cur.toString().trim());
                cur.setLength(0);
                continue;
            }
            cur.append(ch);
        }
        out.add(cur.toString().trim());
        return out;
    }
}
