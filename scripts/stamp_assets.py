#!/usr/bin/env python3
"""Pose un numéro de version sur style.css et app.js, et l'empreinte du script du <head>, dans site/index.html.

GitHub Pages laisse les navigateurs garder ces fichiers en mémoire jusqu'à dix minutes (davantage
sur certains téléphones) : après une mise à jour, la page chargeait l'ancien script. Le numéro est
l'empreinte du fichier : il change quand le fichier change, et seulement alors.

    python3 scripts/stamp_assets.py            écrit les numéros dans index.html
    python3 scripts/stamp_assets.py --check    échoue si index.html n'est pas à jour (CI)

Il écrit aussi, dans site/sw.js, la liste des fichiers que l'application garde pour s'ouvrir hors ligne et une empreinte
de l'ensemble : quand un fichier change, le cache de l'ancienne version est jeté et refait.

La politique de sécurité du contenu (balise <meta http-equiv="Content-Security-Policy">) n'autorise que les
scripts du site et le petit script du <head> (thème posé avant le premier rendu), désigné par son empreinte
SHA-256. Modifier ce script change son empreinte : ce programme la remet à jour dans la politique.
"""

import base64
import hashlib
import json
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
ASSETS = {
    "style.css": r'(href=")style\.css(?:\?v=[0-9a-f]+)?(")',
    "app.js": r'(src=")app\.js(?:\?v=[0-9a-f]+)?(")',
}


SW_BLOCK = re.compile(r"(// >>> généré par scripts/stamp_assets\.py\n).*?(// <<< fin généré)", re.S)
# gardé hors ligne en plus de style.css et app.js ; les dossiers sont lus tels quels (tout fichier du dossier compte)
SW_FICHIERS = ["manifest.webmanifest", "favicon.svg", "airflow-antec-c8.webp"]
SW_DOSSIERS = {"icons": ".png", "fonts": ".woff2", "logo": ".png"}


def digest(name: str) -> str:
    return hashlib.sha256((SITE / name).read_bytes()).hexdigest()[:10]


def precache(stamped_html: str) -> list[str]:
    """Adresses relatives à site/, dans l'ordre : la page, puis les fichiers numérotés, puis le reste."""
    urls = ["./", f"style.css?v={digest('style.css')}", f"app.js?v={digest('app.js')}", *SW_FICHIERS]
    for dossier, ext in SW_DOSSIERS.items():
        urls += sorted(f"{dossier}/{f.name}" for f in (SITE / dossier).iterdir() if f.suffix == ext)
    return urls


def sw_stamped(sw: str, stamped_html: str) -> str:
    """Remplace le bloc généré de sw.js. L'empreinte couvre la page et chaque fichier gardé : un seul octet de
    différence change le nom du cache, donc l'ancien est jeté à l'activation."""
    urls = precache(stamped_html)
    empreintes = [hashlib.sha256(stamped_html.encode("utf-8")).hexdigest()[:10]]
    empreintes += [digest(u.split("?")[0]) for u in urls[1:]]
    version = hashlib.sha256(("\n".join(f"{u}:{e}" for u, e in zip(urls, empreintes))).encode()).hexdigest()[:10]
    liste = ",\n".join(f"  {json.dumps(u)}" for u in urls)
    bloc = f"\\g<1>const VERSION = {json.dumps(version)};\nconst PRECACHE = [\n{liste},\n];\n\\g<2>"
    new, n = SW_BLOCK.subn(bloc, sw)
    if n != 1:
        raise SystemExit("sw.js : le bloc « généré par scripts/stamp_assets.py » doit apparaître une seule fois")
    return new


def inline_script_hash(html: str) -> str:
    """Empreinte CSP du seul script en ligne de la page."""
    scripts = re.findall(r"<script>(.*?)</script>", html, flags=re.S)
    if len(scripts) != 1:
        raise SystemExit(f"index.html : un seul script en ligne attendu (trouvé {len(scripts)})")
    return "sha256-" + base64.b64encode(hashlib.sha256(scripts[0].encode("utf-8")).digest()).decode()


def stamped(html: str) -> str:
    html, n = re.subn(r"'sha256-[A-Za-z0-9+/=]+'", f"'{inline_script_hash(html)}'", html)
    if n != 1:
        raise SystemExit(f"index.html : l'empreinte du script doit apparaître une seule fois dans la politique (trouvé {n})")
    for name, pattern in ASSETS.items():
        html, n = re.subn(pattern, rf"\g<1>{name}?v={digest(name)}\g<2>", html)
        if n != 1:
            raise SystemExit(f"index.html : {name} doit apparaître une seule fois (trouvé {n})")
    return html


def main(argv: list[str]) -> int:
    index, sw_fichier = SITE / "index.html", SITE / "sw.js"
    html, sw = index.read_text(encoding="utf-8"), sw_fichier.read_text(encoding="utf-8")
    new_html = stamped(html)
    new_sw = sw_stamped(sw, new_html)
    if "--check" in argv:
        if new_html != html or new_sw != sw:
            print("site/index.html ou site/sw.js n'est pas à jour : lance `python3 scripts/stamp_assets.py` et commite le résultat.")
            return 1
        print("OK : numéros de version de style.css et app.js, et liste de sw.js, à jour.")
        return 0
    if new_html != html or new_sw != sw:
        index.write_text(new_html, encoding="utf-8")
        sw_fichier.write_text(new_sw, encoding="utf-8")
        print("site/index.html et site/sw.js mis à jour.")
    else:
        print("Déjà à jour.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
