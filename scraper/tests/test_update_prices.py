import copy
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path

import fakes
from fakes import load_data, make_fetcher, product_html
from test_recompute import check
from update_prices import main, run, tracked_items
from report import render_report

TODAY = date(2026, 11, 1)
SRC = lambda *pairs: {"sources": [{"retailer": r, "url": u} for r, u in pairs]}


def cfg_cpu(**extra):
    return {"match": ["9800x3d"], "exclude": ["tray"], "qty": 1, **SRC(("A", "https://a.fr/cpu"), ("B", "https://b.fr/cpu")), **extra}


class Passage(unittest.TestCase):
    def test_articles_suivis(self):
        ids = [i for i, _ in tracked_items(load_data())]
        self.assertIn("cpu", ids)
        self.assertNotIn("clavier", ids)            # déjà acheté : figé
        self.assertNotIn("hdd", ids)                # déjà possédé
        self.assertNotIn("cornieres", ids)          # gratuit
        self.assertEqual(len(ids), 29)

    def test_deux_sites_concordants_ecrivent_le_prix_et_gardent_le_fichier_coherent(self):
        d = load_data()
        f, _, _ = make_fetcher({"https://a.fr/cpu": product_html("AMD Ryzen 7 9800X3D Boxed", "459.90"),
                                "https://b.fr/cpu": product_html("Ryzen 7 9800X3D", "460.10")})
        res = run(d, {"items": {"cpu": cfg_cpu()}}, f, TODAY, log=lambda *_: None)
        self.assertEqual(res.decisions["cpu"].status, "updated")
        self.assertEqual(res.applied["cpu"], (444, 459.9))
        self.assertEqual(d["meta"]["last_verified"], "2026-11-01")
        self.assertEqual(d["meta"]["next_verification"], "2026-11-15")
        self.assertEqual(check(d)[0], 0, check(d)[1])

    def test_une_seule_source_est_proposee_et_rien_n_est_ecrit(self):
        d = load_data(); before = copy.deepcopy(d)
        f, _, _ = make_fetcher({"https://a.fr/cpu": product_html("Ryzen 7 9800X3D", "470")})
        res = run(d, {"items": {"cpu": cfg_cpu()}}, f, TODAY, log=lambda *_: None)
        self.assertEqual(res.decisions["cpu"].status, "proposed")
        self.assertEqual(d["budget_summary"], before["budget_summary"])
        self.assertEqual(d["pc_components"][0]["price"], 444)

    def test_un_produit_different_n_est_jamais_retenu(self):
        d = load_data()
        f, _, _ = make_fetcher({"https://a.fr/cpu": product_html("Ryzen 7 9800X3D tray", "430"),
                                "https://b.fr/cpu": product_html("Ryzen 5 7600X", "200")})
        res = run(d, {"items": {"cpu": cfg_cpu()}}, f, TODAY, log=lambda *_: None)
        self.assertEqual(res.decisions["cpu"].status, "unknown")

    def test_essai_a_blanc_ne_modifie_rien(self):
        d = load_data(); before = copy.deepcopy(d)
        f, _, _ = make_fetcher({"https://a.fr/cpu": product_html("Ryzen 7 9800X3D", "459.9"), "https://b.fr/cpu": product_html("Ryzen 7 9800X3D", "460")})
        res = run(d, {"items": {"cpu": cfg_cpu()}}, f, TODAY, dry_run=True, log=lambda *_: None)
        self.assertEqual(res.decisions["cpu"].status, "updated")
        self.assertEqual(d, before)

    def test_selection_partielle_ne_date_pas_le_releve(self):
        d = load_data(); before = copy.deepcopy(d)
        f, _, _ = make_fetcher({"https://a.fr/cpu": product_html("Ryzen 7 9800X3D", "459.9"), "https://b.fr/cpu": product_html("Ryzen 7 9800X3D", "460")})
        run(d, {"items": {"cpu": cfg_cpu()}}, f, TODAY, only={"cpu"}, log=lambda *_: None)
        self.assertEqual(d, before)

    def test_releve_peu_verifie_ne_date_pas_mais_un_prix_ecrit_date(self):
        # 1 article vérifié sur 4 couverts (< 50 %), sans prix modifié : last_verified inchangé
        d = load_data(); before = d["meta"]["last_verified"]
        pages = {"https://a.fr/cpu": product_html("Ryzen 7 9800X3D", "444"), "https://b.fr/cpu": product_html("Ryzen 7 9800X3D", "444.2")}
        items = {"cpu": cfg_cpu()}
        for i in ("cm", "ram", "ssd"):
            items[i] = {"match": [], "exclude": [], **SRC(("A", f"https://a.fr/{i}"), ("B", f"https://b.fr/{i}"))}
        f, _, _ = make_fetcher(pages)
        res = run(d, {"items": items}, f, TODAY, log=lambda *_: None)
        self.assertFalse(res.marked_verified)
        self.assertEqual(d["meta"]["last_verified"], before)
        self.assertEqual(d["meta"]["last_run"]["verified"], 1)

    def test_articles_sans_source_sont_listes_pas_modifies(self):
        d = load_data()
        f, _, _ = make_fetcher({})
        res = run(d, {"items": {}}, f, TODAY, log=lambda *_: None)
        self.assertTrue(all(x.status == "uncovered" for x in res.decisions.values()))
        self.assertIn("sans source", render_report(res))

    def _passage_mixte(self, **kw):
        """cpu confirmé par 2 sites, cm par 1 seul, gpu introuvable ; os et les autres sans source."""
        d = load_data()
        sources = {"items": {
            "cpu": cfg_cpu(),
            "cm": {"match": ["b850"], "exclude": [], "qty": 1, **SRC(("A", "https://a.fr/cm"), ("B", "https://b.fr/cm"))},
            "gpu": {"match": ["5070"], "exclude": [], "qty": 1, **SRC(("A", "https://a.fr/gpu"))},
        }}
        f, _, _ = make_fetcher({"https://a.fr/cpu": product_html("AMD Ryzen 7 9800X3D", "459.90"),
                                "https://b.fr/cpu": product_html("Ryzen 7 9800X3D", "460.10"),
                                "https://a.fr/cm": product_html("ASUS ROG B850-A", "283"),
                                "https://a.fr/gpu": product_html("Clavier gamer", "50")})
        res = run(d, sources, f, TODAY, log=lambda *_: None, **kw)
        return d, res

    def test_chaque_article_suivi_recoit_son_etat_de_verification(self):
        d, res = self._passage_mixte()
        par_id = {i["id"]: i for sec in ("pc_components", "screens", "peripherals", "mobilier", "outils_bureau") for i in d[sec]}
        for item_id in res.tracked:
            v = par_id[item_id].get("verif")
            self.assertIsNotNone(v, f"{item_id} sans état de vérification")
            self.assertEqual(v["date"], "2026-11-01")
        self.assertEqual(par_id["cpu"]["verif"]["etat"], "verifie")
        self.assertEqual(par_id["cm"]["verif"]["etat"], "a_confirmer")
        self.assertIn("1 source valide sur 2", par_id["cm"]["verif"]["raison"])
        self.assertEqual(par_id["gpu"]["verif"]["etat"], "sans_reponse")
        self.assertTrue(par_id["gpu"]["verif"]["raison"])
        self.assertEqual(par_id["os"]["verif"]["etat"], "sans_source")

    def test_essai_a_blanc_et_selection_partielle_n_ecrivent_aucun_etat(self):
        for kw in ({"dry_run": True}, {"only": {"cpu"}}):
            d, _ = self._passage_mixte(**kw)
            avec = [i["id"] for sec in ("pc_components", "screens", "peripherals", "mobilier", "outils_bureau") for i in d[sec] if "verif" in i]
            self.assertEqual(avec, [], kw)

    def test_le_rapport_commence_par_les_articles_non_verifies_et_leur_raison(self):
        d, res = self._passage_mixte()
        md = render_report(res)
        self.assertIn("### Articles non vérifiés", md)
        debut = md.index("### Articles non vérifiés")
        self.assertLess(debut, md.index("<details>"))
        bloc = md[debut:md.index("###", debut + 5)]
        self.assertIn("1 source valide sur 2", bloc)       # la carte mère, avec sa raison
        self.assertIn("sans source", bloc)                 # les articles sans fiche
        self.assertNotIn("Ryzen", bloc)                    # le CPU est vérifié : absent de la liste

    def test_le_controle_de_coherence_refuse_un_etat_de_verification_invalide(self):
        d, _ = self._passage_mixte()
        self.assertEqual(check(d)[0], 0, check(d)[1])           # ce que le relevé écrit est accepté
        for mauvais in ({"date": "2026-11-01", "etat": "ok"}, {"date": "hier", "etat": "verifie"}, "verifie",
                        {"date": "2026-11-01", "etat": "a_confirmer", "raison": 3}):
            d2 = copy.deepcopy(d)
            d2["pc_components"][0]["verif"] = mauvais
            code, texte = check(d2)
            self.assertEqual(code, 1, mauvais)
            self.assertIn("verif invalide", texte)

    def test_le_controle_de_coherence_refuse_une_fiche_technique_mal_formee(self):
        d = load_data()
        bonne = {"source": "LDLC", "url": "https://www.ldlc.com/fiche/PB1.html", "date": "2026-12-10",
                 "groupes": [{"titre": "Performances", "lignes": [["Lecture", "7450 Mo/s"]]}]}
        d["pc_components"][0]["fiche"] = bonne
        self.assertEqual(check(d)[0], 0, check(d)[1])
        for mauvaise in ({**bonne, "url": "http://x"}, {**bonne, "date": "hier"}, {**bonne, "groupes": []},
                         {**bonne, "groupes": [{"titre": "T", "lignes": [["seul libellé"]]}]},
                         {**bonne, "groupes": [{"titre": "T", "lignes": [["k", "x" * 401]]}]}, "texte"):
            d2 = copy.deepcopy(d)
            d2["pc_components"][0]["fiche"] = mauvaise
            code, texte = check(d2)
            self.assertEqual(code, 1, mauvaise)
            self.assertIn("fiche technique invalide", texte)

    def test_sans_cle_serpapi_un_article_cherche_par_recherche_n_est_pas_declare_sans_source(self):
        d = load_data()
        gpu = next(i for i in d["pc_components"] if i["id"] == "gpu")
        gpu["verif"] = {"date": "2026-10-15", "etat": "verifie"}            # état d'un relevé précédent, fait avec la clé
        sources = {"items": {"gpu": {"match": ["5070"], "exclude": [], "qty": 1, "query": "RTX 5070 Ti", "sources": []}}}
        f, _, _ = make_fetcher({})
        res = run(d, sources, f, TODAY, log=lambda *_: None)                 # ni shop ni amazon : recherches désactivées
        self.assertEqual(res.decisions["gpu"].status, "uncovered")
        self.assertIn("SerpApi", res.decisions["gpu"].reason)
        self.assertEqual(gpu["verif"], {"date": "2026-10-15", "etat": "verifie"})   # rien n'a été vérifié : on ne l'écrase pas
        self.assertIn("SerpApi", render_report(res))

    def test_les_vraies_sources_couvrent_tout_article_suivi_par_une_fiche_ou_une_recherche(self):
        """Décision d'Antoni (10/12/2026) : vraiment tous les prix suivis. Un article suivi sans fiche ni recherche
        reste « sans source » : seuls les outils de montage (deux produits à choisir) sont encore dans ce cas."""
        import json as _json
        from update_prices import SOURCES_FILE, PRICES_FILE, load_sources
        data = _json.loads(PRICES_FILE.read_text(encoding="utf-8"))
        cfg = load_sources(SOURCES_FILE, data)["items"]           # lève une erreur si un identifiant est inconnu
        sans = [i for i, _ in tracked_items(data)
                if not [x for x in cfg.get(i, {}).get("sources", []) if not x.get("link_only")] and not cfg.get(i, {}).get("query")]
        self.assertEqual(sorted(sans), ["outils_montage"])
        for i in ("os", "support_msi"):
            self.assertTrue(cfg[i]["match"] and cfg[i]["query"], i)

    def test_le_filtre_de_la_ram_ne_retient_que_la_reference_cl38_choisie(self):
        """Antoni a remplacé la CL30 par la Vengeance RGB 32 Go DDR5-6000 CL38 (CMH32GX5M2D6000Z38W, décision du 10/12/2026).
        Les titres de Google Shopping et d'Amazon ne disent ni la latence ni la couleur : seule la référence dans le titre
        prouve que c'est ce produit ; une CL30, une CL36 ou une autre marque ne doivent jamais confirmer son prix."""
        import json as _json
        import shopping
        from update_prices import SOURCES_FILE
        cfg = _json.loads(SOURCES_FILE.read_text(encoding="utf-8"))["items"]["ram"]
        offre = lambda t: shopping.ShopOffer(t, "Marchand", 720.0, "https://g/x")
        for accepte in ("Corsair Vengeance DDR5 6000MT/s CMH32GX5M2D6000Z38W (Amazon)",
                        "CORSAIR Vengeance RGB 32GB (2x16GB) DDR5 6000MHz cmh32gx5m2d6000z38w Blanc"):
            self.assertEqual(len(shopping.to_results([offre(accepte)], cfg, set())), 1, accepte)
        for refuse in ("Corsair Vengeance RGB 32 Go (2 x 16 Go) DDR5 6000 MHz CL30 Blanc CMH32GX5M2B6000C30W",   # l'ancienne CL30
                       "Corsair Vengeance RGB 32 Go DDR5 6000 MHz CL36 CMH32GX5M2B6000C36W",
                       "Kingston FURY Beast RGB 32 Go DDR5 6000 MHz CL38",
                       "Corsair Vengeance RGB 64 Go (2x32 Go) DDR5 6000 CMH64GX5M2D6000Z38W"):
            self.assertEqual(shopping.to_results([offre(refuse)], cfg, set()), [], refuse)

    def test_le_filtre_du_velcro_suit_le_produit_decrit_one_wrap_blanc_10_mm_5_m(self):
        """Le descriptif de la carte dit « Velcro One-Wrap blanc 10 mm × 5 m » (confirmé par Antoni le 10/12/2026) : le relevé
        doit chercher ce produit, pas un scratch AIRUEEK 20 mm qui n'a rien à voir avec ce qu'il achètera."""
        import json as _json
        import shopping
        from update_prices import SOURCES_FILE
        cfg = _json.loads(SOURCES_FILE.read_text(encoding="utf-8"))["items"]["velcro"]
        offre = lambda t: shopping.ShopOffer(t, "Marchand", 9.0, "https://g/x")
        for accepte in ("VELCRO Brand ONE-WRAP Bande Blanche 10 mm x 5 m",
                        "Velcro One Wrap bande auto-agrippante réutilisable 5 m x 10 mm blanc"):
            self.assertEqual(len(shopping.to_results([offre(accepte)], cfg, set())), 1, accepte)
        for refuse in ("AIRUEEK scratch serre-câble 10 m x 20 mm",
                       "VELCRO Brand ONE-WRAP Bande Noire 10 mm x 5 m"):
            self.assertEqual(shopping.to_results([offre(refuse)], cfg, set()), [], refuse)

    def test_un_releve_tout_verifie_n_a_pas_de_section_non_verifies(self):
        d = load_data()
        f, _, _ = make_fetcher({"https://a.fr/cpu": product_html("Ryzen 7 9800X3D", "459.9"), "https://b.fr/cpu": product_html("Ryzen 7 9800X3D", "460")})
        res = run(d, {"items": {"cpu": cfg_cpu()}}, f, TODAY, only={"cpu"}, dry_run=True, log=lambda *_: None)
        self.assertNotIn("### Articles non vérifiés", render_report(res))

    def test_prix_cible_atteint_seulement_sur_un_prix_verifie(self):
        d = load_data()
        cpu = next(it for it in d["pc_components"] if it["id"] == "cpu")
        cpu["target_price"] = 470
        gpu = next(it for it in d["pc_components"] if it["id"] == "gpu")
        gpu["target_price"] = 1000
        pages = {"https://a.fr/cpu": product_html("Ryzen 7 9800X3D", "459.9"), "https://b.fr/cpu": product_html("Ryzen 7 9800X3D", "460")}
        f, _, _ = make_fetcher(pages)
        res = run(d, {"items": {"cpu": cfg_cpu()}}, f, TODAY, dry_run=True, log=lambda *_: None)
        self.assertEqual(res.targets, {"cpu": 470.0, "gpu": 1000.0})
        text = render_report(res)
        self.assertIn("Prix cibles", text)
        ligne_cpu = next(l for l in text.splitlines() if l.startswith("| CPU |"))
        self.assertIn("cible atteinte", ligne_cpu)
        ligne_gpu = next(l for l in text.splitlines() if l.startswith("| GPU |") and "1 000,00" in l)
        self.assertIn("non vérifié", ligne_gpu)

    def test_prix_cible_invalide_ignore_et_section_absente_sans_cible(self):
        d = load_data()
        next(it for it in d["pc_components"] if it["id"] == "cpu")["target_price"] = "500"
        f, _, _ = make_fetcher({})
        res = run(d, {"items": {}}, f, TODAY, dry_run=True, log=lambda *_: None)
        self.assertEqual(res.targets, {})
        self.assertNotIn("Prix cibles", render_report(res))

    def test_rapport_par_site_et_articles(self):
        d = load_data()
        f, _, _ = make_fetcher({"https://a.fr/cpu": product_html("Ryzen 7 9800X3D", "459.9"), "https://b.fr/cpu": 'x'})
        res = run(d, {"items": {"cpu": cfg_cpu()}}, f, TODAY, dry_run=True, log=lambda *_: None)
        text = render_report(res)
        self.assertIn("a.fr", text)
        self.assertIn("b.fr", text)
        self.assertIn("Détail des prix", text)

    def test_cli_ecrit_les_donnees_et_le_rapport(self):
        d = load_data()
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            data_path, src_path, rep = tmp / "prices.json", tmp / "sources.json", tmp / "rapport.md"
            data_path.write_text("\n" + json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            src_path.write_text(json.dumps({"items": {"cpu": cfg_cpu()}}), encoding="utf-8")
            import update_prices
            fake_pages = {"https://a.fr/cpu": product_html("Ryzen 7 9800X3D", "459.9"), "https://b.fr/cpu": product_html("Ryzen 7 9800X3D", "460")}
            f, _, _ = make_fetcher(fake_pages)
            original = update_prices.Fetcher
            update_prices.Fetcher = lambda s, delay: f
            try:
                self.assertEqual(main(["--data", str(data_path), "--sources", str(src_path), "--report", str(rep)]), 0)
            finally:
                update_prices.Fetcher = original
            written = data_path.read_text(encoding="utf-8")
            self.assertTrue(written.startswith("\n"))                      # le format du fichier est préservé
            self.assertEqual(json.loads(written)["pc_components"][0]["price"], 459.9)   # le moins cher de 459,90 et 460,00
            self.assertIn("Prix mis à jour", rep.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
