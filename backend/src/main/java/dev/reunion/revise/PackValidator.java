package dev.reunion.revise;

import tools.jackson.databind.JsonNode;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

public final class PackValidator {
    public static final int MAX_ITEMS = 4000;
    public static final int MAX_MEDIA_BYTES = 2 * 1024 * 1024;
    public static final int MAX_ZIP_BYTES = 8 * 1024 * 1024;
    public static final int MAX_UNCOMPRESSED = 16 * 1024 * 1024;
    private static final Pattern ID = Pattern.compile("^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$");
    private static final Pattern SLUG = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final Pattern HTML = Pattern.compile("</?[a-z][\\s\\S]*>", Pattern.CASE_INSENSITIVE);
    private static final Pattern SCRIPT = Pattern.compile("javascript:|data:text/html|<script", Pattern.CASE_INSENSITIVE);
    private static final Set<String> TYPES = Set.of(
            "qcm", "vrai_faux", "reponse_courte", "numerique", "trous", "appariement",
            "ordre", "ouverte", "probleme", "flashcard");
    private static final Set<String> STATUTS = Set.of("officiel", "etabli", "notes", "discute");

    private PackValidator() {
    }

    public record Issue(String path, String severity, String message, String hint) {
    }

    public record Report(boolean ok, List<Issue> issues, Map<String, Object> stats, JsonNode pack) {
        public Map<String, Object> asMap() {
            var body = new LinkedHashMap<String, Object>();
            body.put("ok", ok);
            body.put("issues", issues.stream().map(i -> Map.of(
                    "path", i.path(), "severity", i.severity(), "message", i.message(), "hint", i.hint()
            )).toList());
            body.put("stats", stats);
            return body;
        }
    }

    public static Report validate(JsonNode pack, Set<String> mediaNames, JsonNode previous) {
        List<Issue> issues = new ArrayList<>();
        if (pack == null || !pack.isObject()) {
            issues.add(error("", "Le pack doit être un objet JSON."));
            return finish(issues, pack);
        }
        if (!"kam-pack".equals(text(pack, "format"))) issues.add(error("format", "Doit valoir \"kam-pack\"."));
        if (pack.path("schemaVersion").asInt() != 1) issues.add(error("schemaVersion", "Seule la version 1 est acceptée."));
        JsonNode matiere = pack.path("matiere");
        if (!matiere.isObject()) issues.add(error("matiere", "Objet matière obligatoire."));
        else {
            if (!SLUG.matcher(text(matiere, "id")).matches()) issues.add(error("matiere.id", "Identifiant de matière invalide."));
            if (text(matiere, "titre").isBlank()) issues.add(error("matiere.titre", "Titre obligatoire."));
            String lang = text(matiere, "langue");
            if (!"fr".equals(lang) && !"en".equals(lang)) issues.add(error("matiere.langue", "Langue fr ou en."));
        }
        JsonNode themes = pack.path("themes");
        JsonNode sources = pack.path("sources");
        JsonNode items = pack.path("items");
        JsonNode fiches = pack.path("fiches");
        if (!pack.path("bareme").isObject()) issues.add(error("bareme", "Barème obligatoire."));
        if (items.isArray() && items.size() > MAX_ITEMS) issues.add(error("items", "Trop d'items."));

        Set<String> themeIds = new HashSet<>();
        int ti = 0;
        for (JsonNode theme : themes) {
            String id = text(theme, "id");
            if (!ID.matcher(id).matches() || !themeIds.add(id)) issues.add(error("themes[" + ti + "].id", "Thème invalide ou dupliqué."));
            if (text(theme, "titre").isBlank()) issues.add(error("themes[" + ti + "].titre", "Titre obligatoire."));
            ti++;
        }
        Set<String> sourceIds = new HashSet<>();
        int si = 0;
        for (JsonNode source : sources) {
            String id = text(source, "id");
            if (!ID.matcher(id).matches() || !sourceIds.add(id)) issues.add(error("sources[" + si + "].id", "Source invalide ou dupliquée."));
            si++;
        }
        Set<String> ficheIds = new HashSet<>();
        int fi = 0;
        for (JsonNode fiche : fiches) {
            String id = text(fiche, "id");
            if (!ID.matcher(id).matches() || !ficheIds.add(id)) issues.add(error("fiches[" + fi + "].id", "Fiche invalide ou dupliquée."));
            if (fiche.hasNonNull("theme") && !themeIds.contains(text(fiche, "theme"))) {
                issues.add(error("fiches[" + fi + "].theme", "Thème inconnu."));
            }
            fi++;
        }
        Set<String> itemIds = new HashSet<>();
        Set<String> usedMedia = new HashSet<>();
        int ii = 0;
        for (JsonNode item : items) {
            String p = "items[" + ii + "]";
            String id = text(item, "id");
            if (!ID.matcher(id).matches() || !itemIds.add(id)) issues.add(error(p + ".id", "Identifiant d'item invalide ou dupliqué."));
            String type = text(item, "type");
            if (!TYPES.contains(type)) issues.add(error(p + ".type", "Type inconnu."));
            if (!themeIds.contains(text(item, "theme"))) issues.add(error(p + ".theme", "Thème inconnu."));
            if (item.hasNonNull("source") && !sourceIds.contains(text(item, "source"))) {
                issues.add(error(p + ".source", "Source inconnue."));
            }
            if (item.hasNonNull("fiche") && !ficheIds.contains(text(item, "fiche"))) {
                issues.add(error(p + ".fiche", "Fiche inconnue."));
            }
            if (!"flashcard".equals(type)) {
                String statut = item.path("corrige").path("statut").asString("");
                if (!STATUTS.contains(statut)) issues.add(error(p + ".corrige", "Corrigé obligatoire."));
            }
            if ("ouverte".equals(type) && item.path("corrige").isMissingNode()) {
                issues.add(error(p + ".corrige", "Question ouverte sans corrigé refusée."));
            }
            if ("qcm".equals(type)) {
                JsonNode choix = item.path("choix");
                JsonNode reponses = item.path("reponses");
                if (!choix.isArray() || choix.size() < 2) issues.add(error(p + ".choix", "Au moins deux choix."));
                if (!reponses.isArray() || reponses.isEmpty()) issues.add(error(p + ".reponses", "Au moins une bonne réponse."));
                for (JsonNode r : reponses) {
                    int idx = r.asInt(-1);
                    if (idx < 0 || idx >= choix.size()) issues.add(error(p + ".reponses", "Index hors bornes."));
                }
            }
            if (item.path("media").isArray()) {
                for (JsonNode m : item.path("media")) {
                    usedMedia.add(m.asString());
                    if (mediaNames != null && !mediaNames.isEmpty() && !mediaNames.contains(m.asString())) {
                        issues.add(error(p + ".media", "Média manquant : " + m.asString()));
                    }
                }
            }
            ii++;
        }
        String html = findHtml(pack, "", 0);
        if (html != null) issues.add(error(html, "HTML ou script interdit."));
        if (mediaNames != null) {
            for (String name : mediaNames) {
                if (!usedMedia.contains(name)) issues.add(warn("media", "Fichier orphelin " + name + "."));
            }
        }
        if (previous != null && previous.path("items").isArray()) {
            Set<String> old = new HashSet<>();
            for (JsonNode it : previous.path("items")) old.add(text(it, "id"));
            for (String id : old) {
                if (!itemIds.contains(id)) issues.add(warn("diff", "Question supprimée : " + id + "."));
            }
        }
        return finish(issues, pack);
    }

    private static Report finish(List<Issue> issues, JsonNode pack) {
        boolean ok = issues.stream().noneMatch(i -> "error".equals(i.severity()));
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("items", pack != null && pack.path("items").isArray() ? pack.path("items").size() : 0);
        return new Report(ok, issues, stats, pack);
    }

    private static String findHtml(JsonNode node, String path, int depth) {
        if (depth > 8) return path;
        if (node == null || node.isNull()) return null;
        if (node.isString()) {
            String v = node.asString();
            if (HTML.matcher(v).find() || SCRIPT.matcher(v).find()) return path;
            return null;
        }
        if (node.isArray() || node.isObject()) {
            int i = 0;
            for (JsonNode child : node) {
                String next = node.isArray() ? path + "[" + i + "]" : path;
                String hit = findHtml(child, next, depth + 1);
                if (hit != null) return hit;
                i++;
            }
        }
        return null;
    }

    private static Issue error(String path, String message) {
        return new Issue(path, "error", message, "");
    }

    private static Issue warn(String path, String message) {
        return new Issue(path, "warning", message, "");
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString("");
    }
}
