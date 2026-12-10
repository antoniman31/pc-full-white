"""Fiche technique complète d'un produit, lue sur la fiche LDLC en français.

Le relevé lit déjà la page de chaque produit pour son prix ; la fiche technique vient d'une requête de plus, sur la
version française de la même page (les prix, eux, se lisent sur les adresses de sources.json). Rien n'est inventé :
une fiche illisible (site bloqué, page sans tableau, tableau trop court) donne `None`, et le site affiche alors « fiche
non lue » avec un lien vers la page du produit.

Format écrit dans data/prices.json, sous la clé `fiche` de l'article :
    {"source": "LDLC", "url": "https://www.ldlc.com/fiche/PB….html", "date": "2026-12-10",
     "groupes": [{"titre": "Performances", "lignes": [["Vitesse en lecture", "7450 Mo/s"], …]}, …]}
"""

import re
from datetime import date
from urllib.parse import urlsplit

from bs4 import BeautifulSoup

from aggregate import has_token
from fetch import Fetcher

MIN_LIGNES = 3          # en dessous, ce n'est pas un vrai tableau de caractéristiques (page d'erreur, de liste…)
MAX_VALEUR = 400        # une valeur plus longue est un texte juridique ou un bandeau, pas une caractéristique
IGNORER = ("garantie légale", "adresse postale", "adresse électronique", "personne responsable", "informations de sécurité")


def _texte(cellule) -> str:
    """Texte d'une cellule sans les cases à cocher de filtre (leur libellé double la valeur : « Samsung Samsung »)."""
    for x in cellule.select("input, label"):
        x.decompose()
    return " ".join(cellule.get_text(" ", strip=True).split())


def parse_fiche_ldlc(html: str) -> list[dict]:
    """Groupes et lignes du tableau `#product-parameters`. Une ligne sans libellé prolonge la valeur de la précédente."""
    table = BeautifulSoup(html, "html.parser").select_one("table#product-parameters")
    if table is None:
        return []
    groupes: list[dict] = []
    for tr in table.select("tr"):
        titre = tr.select_one("td.title")
        if titre is not None:
            groupes.append({"titre": " ".join(titre.get_text(" ", strip=True).split()), "lignes": []})
        if not groupes:
            continue
        valeur = tr.select_one("td.checkbox")
        if valeur is None:
            continue
        v = _texte(valeur)
        libelle = tr.select_one("td.label")
        if libelle is None:                       # suite de la ligne précédente (plusieurs valeurs pour un même libellé)
            if v and groupes[-1]["lignes"]:
                groupes[-1]["lignes"][-1][1] += f" · {v}"
            continue
        k = " ".join(libelle.get_text(" ", strip=True).split())
        if k and v and len(v) <= MAX_VALEUR and not any(k.lower().startswith(m) for m in IGNORER):
            groupes[-1]["lignes"].append([k, v])
    return [g for g in groupes if g["lignes"]]


def fiche_url(cfg: dict) -> str | None:
    """Adresse de la fiche française : celle fixée à la main (`fiche_url` dans sources.json), sinon déduite de la source
    LDLC de l'article (…/en/product/PB123.html → …/fiche/PB123.html)."""
    if cfg.get("fiche_url"):
        return cfg["fiche_url"]
    for s in cfg.get("sources", []):
        m = re.search(r"ldlc\.com/(?:\w\w/)?(?:product|fiche)/(PB\d+)\.html", s.get("url", ""))
        if m:
            return f"https://www.ldlc.com/fiche/{m.group(1)}.html"
    return None


def _nom(groupes: list[dict]) -> str:
    """Désignation et modèle de la fiche : de quoi vérifier que c'est bien le produit suivi."""
    return " ".join(v for g in groupes for k, v in g["lignes"] if k.lower().startswith(("désignation", "modèle")))


def read_fiche(fetcher: Fetcher, url: str, today: date, match: list[str] | None = None) -> dict | None:
    """`match` : les mêmes motifs que ceux qui filtrent les prix (sources.json). Une fiche qui ne les satisfait pas est
    celle d'un autre produit (variante, couleur) : mieux vaut « non lue » qu'une fiche fausse."""
    host = urlsplit(url).netloc
    if not host.endswith("ldlc.com"):
        return None                               # un seul format de fiche est géré ; les autres sites restent « non lus »
    fr = fetcher.get(url)
    if fr.status != "ok":
        return None
    groupes = parse_fiche_ldlc(fr.text)
    if sum(len(g["lignes"]) for g in groupes) < MIN_LIGNES:
        return None
    if match and (nom := _nom(groupes)) and not all(has_token(nom, m) for m in match):
        return None
    return {"source": "LDLC", "url": url, "date": today.isoformat(), "groupes": groupes}
