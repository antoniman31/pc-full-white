"""Rapport Markdown d'un passage : sert de description à la Pull Request."""

from collections import Counter
from urllib.parse import urlsplit

from aggregate import Decision, SourceResult

STATUS_LABEL = {"ok": "ok", "bloque": "bloqué", "robots": "interdit (robots.txt)",
                "introuvable": "introuvable", "erreur_http": "erreur HTTP",
                "reseau": "réseau", "sans_prix": "sans prix"}


def eur(x) -> str:
    return "—" if x is None else f"{x:,.2f} €".replace(",", " ").replace(".", ",")


def _cell(text) -> str:
    return str(text).replace("|", "\\|").replace("\n", " ")


def _src(r: SourceResult) -> str:
    if r.value is not None:
        extra = f" (×{r.value / r.quote.price:g})" if r.quote and r.quote.price and abs(r.value - r.quote.price) > 0.001 else ""
        vu = f" (mémorisée, vue le {r.seen[8:10]}/{r.seen[5:7]})" if r.seen else ""
        return f"[{_cell(r.retailer)}]({r.url}) {eur(r.value)}{extra}{vu}"
    why = r.note or r.detail or STATUS_LABEL.get(r.status, r.status)
    return f"[{_cell(r.retailer)}]({r.url}) ✗ {_cell(why)}"


def render_report(run) -> str:
    """`run` : le RunResult de update_prices.run()."""
    d = run.decisions
    by = lambda s: [i for i, x in d.items() if x.status == s]
    updated, proposed = by("updated"), by("proposed")
    stable, unknown, uncovered = by("stable"), by("unknown"), by("uncovered")
    covered = len(run.tracked) - len(uncovered)
    verified = len(updated) + len(stable)
    L: list[str] = []

    mode = " (essai à blanc : rien n'a été écrit)" if run.dry_run else ""
    L.append(f"Relevé du {run.today.strftime('%d/%m/%Y')}{mode}.")
    L.append("")
    L.append(f"**{verified} prix vérifiés sur {covered} articles couverts** "
             f"({len(run.tracked)} articles à suivre) · {len(updated)} mis à jour · "
             f"{len(proposed)} à confirmer · {len(unknown)} sans réponse exploitable · "
             f"{len(uncovered)} sans source.")
    if run.searches:
        L += ["", f"Recherches Google Shopping / Amazon utilisées : {run.searches[0]} sur {run.searches[1]} (forfait SerpApi gratuit : 250 par mois)."]
    if covered and not verified:
        L += ["", "⚠️ **Aucun prix n'a pu être vérifié.** Les sites ont probablement bloqué le "
              "script : voir la table des sites plus bas."]
    L.append("")

    # Ce qui n'est pas vérifié passe avant tout le reste : c'est le seul endroit où on le voit en clair.
    non_verifies = [i for i in run.tracked if d[i].status in ("proposed", "unknown", "uncovered")]
    if non_verifies:
        L += ["### Articles non vérifiés", "",
              f"{len(non_verifies)} sur {len(run.tracked)} : leur prix reste celui d'avant.", "",
              "| Article | Prix gardé | Pourquoi |", "|---|---:|---|"]
        for i in non_verifies:
            x = d[i]
            if x.status == "uncovered":
                why = x.reason or "sans source : estimation non suivie"
            else:
                why = x.reason or "aucune offre exploitable"
            if x.status == "proposed" and x.new is not None:
                why += f" (proposé : {eur(x.new)})"
            L.append(f"| {_cell(run.names[i])} | {eur(x.old)} | {_cell(why)} |")
        L.append("")

    # Fiches techniques : dire lesquelles manquent, comme les prix non vérifiés (une fiche non lue s'affiche « non lue » sur le site).
    fiches = getattr(run, "fiches", None)
    if fiches is not None:
        non_lues = [i for i in run.tracked if not fiches.get(i)]
        L += ["### Fiches techniques", "",
              f"{len(run.tracked) - len(non_lues)} fiches lues sur {len(run.tracked)} articles suivis." + (
                  " Non lues : " + ", ".join(_cell(run.names[i]) for i in non_lues) + "." if non_lues else ""), ""]

    # Prix cibles : ce qui fait économiser, c'est d'acheter au bon moment, pas de suivre une courbe.
    # Seul un prix vérifié aujourd'hui (mis à jour ou stable) compte comme « atteint » : un prix
    # « à confirmer » repose sur une seule source et déclencherait de fausses alertes.
    if getattr(run, "targets", None):
        L += ["### 🎯 Prix cibles", "", "| Article | Prix vérifié | Cible | Écart |", "|---|---:|---:|---|"]
        for i, cible in run.targets.items():
            x = d[i]
            prix = x.new if x.status in ("updated", "stable") else None
            if prix is None:
                L.append(f"| {_cell(run.names[i])} | non vérifié | {eur(cible)} | — |")
                continue
            ecart = (prix - cible) / cible
            etat = "✅ **cible atteinte**" if prix <= cible else f"{ecart:+.1%}"
            L.append(f"| {_cell(run.names[i])} | {eur(prix)} | {eur(cible)} | {etat} |")
        L.append("")

    if updated:
        L += ["### Prix mis à jour", "", "| Article | Ancien | Nouveau | Écart | Sources |", "|---|---:|---:|---:|---|"]
        for i in updated:
            x: Decision = d[i]
            L.append(f"| {_cell(run.names[i])} | {eur(x.old)} | **{eur(x.new)}** | "
                     f"{(x.new - x.old) / x.old:+.1%} | {' · '.join(_src(r) for r in x.used)} |")
        L.append("")
    if proposed:
        L += ["### À confirmer (non appliqués)", "",
              "| Article | Actuel | Proposé | Pourquoi | Sources |", "|---|---:|---:|---|---|"]
        for i in proposed:
            x = d[i]
            L.append(f"| {_cell(run.names[i])} | {eur(x.old)} | {eur(x.new)} | {_cell(x.reason)} | "
                     f"{' · '.join(_src(r) for r in x.used) or '—'} |")
        L.append("")

    L += ["<details><summary>Détail des prix, article par article</summary>", "",
          "| Article | Actuel | Retenu | État | Sources |", "|---|---:|---:|---|---|"]
    state = {"updated": "mis à jour", "stable": "stable", "proposed": "à confirmer",
             "unknown": "sans réponse", "uncovered": "sans source"}
    for i in run.tracked:
        x = d[i]
        srcs = " · ".join(_src(r) for r in x.results) if x.results else "—"
        L.append(f"| {_cell(run.names[i])} | {eur(x.old)} | {eur(x.new) if x.new else '—'} | "
                 f"{state[x.status]} | {srcs} |")
    L += ["", "</details>", ""]

    if run.hosts:
        order = ["ok", "sans_prix", "bloque", "robots", "introuvable", "erreur_http", "reseau"]
        L += ["### Sites interrogés", "", "| Site | " + " | ".join(STATUS_LABEL[s] for s in order) + " |",
              "|---|" + "---:|" * len(order)]
        for host, c in sorted(run.hosts.items()):
            L.append(f"| {host} | " + " | ".join(str(c.get(s, 0) or "") for s in order) + " |")
        L += ["", "« ok » = une page lue (le prix a pu être écarté ensuite : produit différent, hors stock…). "
              "Un site « bloqué » ou « interdit » n'est pas contourné : le script s'identifie "
              "franchement et respecte les robots.txt.", ""]
    if uncovered:
        L += ["### Articles sans source configurée", "",
              "Ajouter leurs adresses dans `scraper/sources.json` pour qu'ils soient suivis :", ""]
        L += [f"- {run.names[i]} ({eur(d[i].old)})" for i in uncovered]
        L.append("")
    return "\n".join(L).rstrip() + "\n"
