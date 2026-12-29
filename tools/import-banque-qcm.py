#!/usr/bin/env python3
"""Reconstruit les JSON d'exposé depuis la banque QCM 2026."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BANQUE = ROOT / "sources" / "ares" / "banque-qcm-exposes-2026.md"
OUT_DIR = ROOT / "sources" / "ares" / "questions"

TOOLS = [
    ("Grafana", "grafana", "supervision", "notes", "Corrigé des étudiants (partie II du QCM Grafana)."),
    ("Netdata", "netdata", "supervision", "notes", "Corrigé des étudiants (tableau récapitulatif du QCM Netdata)."),
    ("Munin", "munin", "supervision", "notes", "Corrigé des étudiants (réponses du QCM Munin)."),
    ("PRTG", "prtg", "supervision", "notes", "Corrigé des étudiants (fin du QCM PRTG)."),
    ("Graylog", "graylog", "supervision", "notes", "Corrigé des étudiants (QCM Graylog)."),
    ("gNMIc", "gnmic", "supervision", "notes", "Corrigé des étudiants (qcm_corrige.pdf gNMIc)."),
    ("Snort", "snort", "securite-ids", "etabli", "Corrigé déduit du rapport Snort (pas de grille fournie)."),
    ("Suricata", "suricata", "securite-ids", "notes", "Corrigé des étudiants (QCM et Correction_QCM_Suricata.pdf)."),
    ("RedBorder", "redborder", "securite-ids", "notes", "Corrigé des étudiants (fin du QCM redBorder)."),
    ("OpenVAS", "openvas", "securite-ids", "notes", "Corrigé des étudiants (annexe du rapport OpenVAS)."),
    ("pfSense", "pfsense", "securite-ids", "etabli", "Corrigé déduit du rapport pfSense (pas de grille fournie)."),
    ("Keycloak", "keycloak", "identite-aaa", "etabli", "Corrigé déduit du rapport et des slides Keycloak."),
    ("Auth0", "auth0", "identite-aaa", "notes", "Corrigé des étudiants (fin du QCM Auth0)."),
    ("FreeRADIUS", "freeradius", "identite-aaa", "notes", "Corrigé des étudiants (fin du QCM FreeRADIUS)."),
    ("OpenLDAP", "openldap", "identite-aaa", "etabli", "Corrigé déduit du rapport et des slides OpenLDAP."),
]

TOOL_BY_NAME = {row[0]: row for row in TOOLS}
NAMES = "|".join(re.escape(row[0]) for row in TOOLS)
QUESTION_RE = re.compile(
    rf"\*\*({NAMES}) Q(\d+)\.\*\*\s*(.+?)(?=\n\*\*(?:{NAMES}) Q|\n## |\Z)",
    re.S,
)
CHOICE_RE = re.compile(r"- ([A-D])\.\s*(.*)")
FLAGGED = {
    ("freeradius", 19),
    ("keycloak", 14),
    ("openldap", 2),
    ("openldap", 3),
    ("openldap", 9),
    ("openldap", 10),
    ("openldap", 11),
    ("openldap", 19),
}
IDENT = re.compile(r"(?<![`\w./-])([A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+)(?![`\w./-])")
EXPECTED = {
    "grafana": 20,
    "netdata": 20,
    "munin": 20,
    "prtg": 20,
    "graylog": 18,
    "gnmic": 20,
    "snort": 20,
    "suricata": 20,
    "redborder": 20,
    "openvas": 20,
    "pfsense": 40,
    "keycloak": 20,
    "auth0": 20,
    "freeradius": 20,
    "openldap": 20,
}


def tidy(text: str) -> str:
    text = (text or "").replace("\u00a0", " ").replace("✅", "")
    text = text.replace("*(plusieurs réponses possibles)*", "(plusieurs réponses possibles)")
    text = re.sub(r"[ \t]+", " ", text).strip()
    return text


def codeify(text: str) -> str:
    if not text or "`" in text:
        return text
    return IDENT.sub(r"`\1`", text)


def difficulty(enonce: str, choix: list[str], answers: list[int]) -> int:
    size = len(enonce) + sum(len(c) for c in choix)
    if len(answers) > 1 or size > 320:
        return 4
    if size < 140:
        return 2
    return 3


def parse_banque(markdown: str) -> list[dict]:
    questions = []
    for match in QUESTION_RE.finditer(markdown):
        name, number, body = match.group(1), int(match.group(2)), match.group(3)
        meta = TOOL_BY_NAME[name]
        lines = body.strip().splitlines()
        enonce = tidy(lines[0])
        choix = []
        answers = []
        explanation = ""
        flags = []
        for line in lines[1:]:
            choice = CHOICE_RE.match(line.strip())
            if choice:
                raw = choice.group(2)
                ok = "✅" in raw
                choix.append(tidy(raw))
                if ok:
                    answers.append(ord(choice.group(1)) - 65)
                continue
            stripped = line.strip()
            if stripped.startswith("Explication"):
                explanation = tidy(stripped.split(":", 1)[-1] if ":" in stripped else stripped)
            elif "flag:" in stripped.lower() or stripped.startswith("⚠"):
                flags.append(tidy(stripped.lstrip("⚠️ ").strip()))
        if len(choix) != 4 or not answers:
            raise SystemExit(f"Question incomplète : {name} Q{number}")
        questions.append(
            {
                "name": name,
                "slug": meta[1],
                "theme": meta[1],
                "famille": meta[2],
                "statut": meta[3],
                "justification": meta[4],
                "n": number,
                "enonce": enonce,
                "choix": choix,
                "reponses": answers,
                "explication": explanation,
                "flags": flags,
            }
        )
    return questions


def item_from(question: dict) -> dict:
    slug = question["slug"]
    number = question["n"]
    flagged = (slug, number) in FLAGGED
    statut = "discute" if flagged else question["statut"]
    justification = question["justification"]
    explanation = question["explication"]
    if flagged:
        note = question["flags"][0] if question["flags"] else "Réponse à confirmer."
        if slug == "freeradius" and number == 19:
            note = (
                "Corrigé des étudiants conservé, mais douteux : il contredit la Q11 "
                "(Access-Challenge permet au serveur de demander une information supplémentaire via le NAS)."
            )
        elif slug == "keycloak" and number == 14:
            note = "Réponse standard OIDC : le refresh token n'est pas détaillé dans le rapport Keycloak."
        else:
            note = "Réponse déduite du fonctionnement standard, non entièrement explicite dans le rapport. " + note
        justification = note
        if note not in explanation:
            explanation = (explanation + " " + note).strip()
    enonce = codeify(question["enonce"])
    choix = [codeify(c) for c in question["choix"]]
    explanation = codeify(explanation)
    item = {
        "id": f"{slug}-{number:02d}",
        "theme": slug,
        "famille": question["famille"],
        "type": "qcm",
        "enonce": enonce,
        "choix": choix,
        "reponses": question["reponses"],
        "explication": explanation,
        "detail": f"question {number}",
        "difficulte": difficulty(enonce, choix, question["reponses"]),
        "corrige_statut": statut,
        "corrige_justification": justification,
    }
    if len(question["reponses"]) > 1:
        item["plusieurs"] = True
        if "(plusieurs réponses possibles)" not in item["enonce"]:
            item["enonce"] = codeify(question["enonce"] + " (plusieurs réponses possibles)")
    return item


def main() -> None:
    markdown = BANQUE.read_text(encoding="utf-8")
    questions = parse_banque(markdown)
    if len(questions) != 318:
        raise SystemExit(f"Attendu 318 questions, obtenu {len(questions)}")
    by_slug: dict[str, list[dict]] = {row[1]: [] for row in TOOLS}
    titles = {row[1]: row[0] for row in TOOLS}
    for question in questions:
        by_slug[question["slug"]].append(item_from(question))
    for slug, expected in EXPECTED.items():
        got = len(by_slug[slug])
        if got != expected:
            raise SystemExit(f"{slug}: {got} questions, attendu {expected}")
        payload = {
            "titre": f"Exposé {titles[slug]}",
            "categorie": "expose",
            "annee": 2026,
            "famille": next(row[2] for row in TOOLS if row[1] == slug),
            "questions": by_slug[slug],
        }
        path = OUT_DIR / f"expose-{slug}.json"
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"wrote {path.name} ({got})")
    print("total", sum(len(v) for v in by_slug.values()))


if __name__ == "__main__":
    main()
