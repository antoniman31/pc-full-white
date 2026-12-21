import unittest
from datetime import date
from pathlib import Path

import fakes
from fakes import load_data, make_fetcher, product_html
from report import render_report
from specs import fiche_url, parse_fiche_ldlc, parse_fiche_mi, parse_fiche_pcandco, read_fiche
from update_prices import run

FIXTURE = (Path(__file__).parent / "fixtures" / "ldlc_fiche_ssd.html").read_text(encoding="utf-8")   # extrait réel de la fiche LDLC du 990 PRO
URL = "https://www.ldlc.com/fiche/PB00512964.html"
TODAY = date(2026, 12, 10)
FIXTURES = Path(__file__).parent / "fixtures"


def _fixture(nom: str) -> str:
    return (FIXTURES / nom).read_text(encoding="utf-8")


class FicheLdlc(unittest.TestCase):
    def test_les_groupes_et_les_lignes_sont_lus_dans_l_ordre(self):
        g = parse_fiche_ldlc(FIXTURE)
        self.assertEqual([x["titre"] for x in g], ["Informations générales", "Principales caractéristiques", "Performances"])
        lignes = dict(sum((x["lignes"] for x in g), []))
        self.assertEqual(lignes["Modèle"], "MZ-V9P2T0BW")
        self.assertEqual(lignes["Vitesse en lecture"], "7450 Mo/s")      # espaces de mise en page écrasés
        self.assertEqual(lignes["Capacité"], "2 To")

    def test_le_libelle_du_filtre_ne_double_pas_la_valeur(self):
        """La fiche répète la marque dans une case à cocher de filtre : « Samsung Samsung » serait faux."""
        lignes = dict(sum((x["lignes"] for x in parse_fiche_ldlc(FIXTURE)), []))
        self.assertEqual(lignes["Marque"], "Samsung")

    def test_une_page_sans_tableau_ne_donne_rien(self):
        self.assertEqual(parse_fiche_ldlc("<html><body><p>Page introuvable</p></body></html>"), [])

    def test_une_valeur_juridique_ou_trop_longue_est_ignoree(self):
        html = ('<table id="product-parameters"><tr class="feature"><td class="title"><h2>Divers</h2></td>'
                '<td class="label"><h3>Garantie légale</h3></td><td class="checkbox">Voir les conditions</td></tr>'
                f'<tr><td class="label"><h3>Notice</h3></td><td class="checkbox">{"x" * 500}</td></tr>'
                '<tr><td class="label"><h3>Poids</h3></td><td class="checkbox">1 kg</td></tr></table>')
        self.assertEqual(parse_fiche_ldlc(html), [{"titre": "Divers", "lignes": [["Poids", "1 kg"]]}])

    def test_plusieurs_valeurs_pour_un_meme_libelle_se_joignent(self):
        html = ('<table id="product-parameters"><tr class="feature"><td class="title"><h2>Connectique</h2></td>'
                '<td class="label"><h3>Ports</h3></td><td class="checkbox">HDMI 2.1</td></tr>'
                '<tr><td class="checkbox">DisplayPort 1.4</td></tr></table>')
        self.assertEqual(parse_fiche_ldlc(html)[0]["lignes"], [["Ports", "HDMI 2.1 · DisplayPort 1.4"]])


class LectureEtAdresse(unittest.TestCase):
    def test_l_adresse_francaise_se_deduit_de_la_source_ldlc_anglaise(self):
        cfg = {"sources": [{"retailer": "topachat", "url": "https://www.topachat.com/x"},
                           {"retailer": "ldlc", "url": "https://www.ldlc.com/en/product/PB00512964.html"}]}
        self.assertEqual(fiche_url(cfg), URL)
        self.assertEqual(fiche_url({"sources": [], "fiche_url": "https://www.ldlc.com/fiche/PB1.html"}), "https://www.ldlc.com/fiche/PB1.html")
        self.assertIsNone(fiche_url({"sources": [{"retailer": "topachat", "url": "https://www.topachat.com/x"}]}))

    def test_une_fiche_lue_porte_sa_source_et_sa_date(self):
        f, _, _ = make_fetcher({URL: FIXTURE})
        fiche = read_fiche(f, URL, TODAY)
        self.assertEqual((fiche["source"], fiche["url"], fiche["date"]), ("LDLC", URL, "2026-12-10"))
        self.assertGreaterEqual(sum(len(g["lignes"]) for g in fiche["groupes"]), 10)

    def test_une_fiche_illisible_donne_none_jamais_un_tableau_vide(self):
        f, _, _ = make_fetcher({URL: "<html><body>Accès refusé</body></html>"})
        self.assertIsNone(read_fiche(f, URL, TODAY))
        f, _, _ = make_fetcher({})                                         # 404
        self.assertIsNone(read_fiche(f, URL, TODAY))

    def test_la_fiche_d_un_autre_produit_est_refusee(self):
        """Une variante (autre modèle ou couleur) ne doit jamais s'afficher sur la carte : « non lue » vaut mieux qu'une fiche fausse."""
        f, _, _ = make_fetcher({URL: FIXTURE})
        self.assertIsNotNone(read_fiche(f, URL, TODAY, ["990 pro", "2 to"]))
        self.assertIsNone(read_fiche(f, URL, TODAY, ["980 pro"]))
        self.assertIsNone(read_fiche(f, URL, TODAY, ["990 pro", "blanc"]))

    def test_un_autre_site_n_est_pas_lu(self):
        f, session, _ = make_fetcher({"https://www.topachat.com/x": FIXTURE})
        self.assertIsNone(read_fiche(f, "https://www.topachat.com/x", TODAY))
        self.assertEqual(session.calls, [])                                # aucune requête inutile


class DansLeReleve(unittest.TestCase):
    CFG = {"items": {"cpu": {"match": ["990 pro"], "exclude": [], "qty": 1, "sources": [
        {"retailer": "ldlc", "url": "https://www.ldlc.com/en/product/PB00512964.html"},
        {"retailer": "B", "url": "https://b.fr/cpu"}]}}}
    PAGES = {"https://www.ldlc.com/en/product/PB00512964.html": product_html("Samsung SSD 990 PRO 2 To", "459.9"),
             "https://b.fr/cpu": product_html("Samsung SSD 990 PRO 2 To", "460"), URL: FIXTURE}

    def passage(self, pages=None, data=None, **kw):
        d = data or load_data()
        f, _, _ = make_fetcher(pages or self.PAGES)
        return d, run(d, self.CFG, f, TODAY, log=lambda *_: None, **kw)

    def test_la_fiche_lue_est_ecrite_sur_l_article(self):
        d, res = self.passage()
        cpu = next(i for i in d["pc_components"] if i["id"] == "cpu")
        self.assertEqual(cpu["fiche"]["source"], "LDLC")
        self.assertEqual(cpu["fiche"]["date"], "2026-12-10")
        self.assertIn("Fiches techniques", render_report(res))

    def test_une_fiche_illisible_garde_celle_du_passage_precedent(self):
        d = load_data()
        ancienne = {"source": "LDLC", "url": URL, "date": "2026-11-01", "groupes": [{"titre": "T", "lignes": [["a", "b"]]}]}
        next(i for i in d["pc_components"] if i["id"] == "cpu")["fiche"] = ancienne
        _, res = self.passage({**self.PAGES, URL: "<html>Accès refusé</html>"}, data=d)
        self.assertEqual(next(i for i in d["pc_components"] if i["id"] == "cpu")["fiche"], ancienne)
        self.assertIn("Non lues", render_report(res))

    def test_un_essai_et_un_passage_limite_n_ecrivent_ni_ne_lisent_la_fiche(self):
        d, res = self.passage(dry_run=True)
        self.assertNotIn("fiche", next(i for i in d["pc_components"] if i["id"] == "cpu"))
        d, res = self.passage(only={"cpu"})
        self.assertIsNone(res.fiches)
        self.assertNotIn("fiche", next(i for i in d["pc_components"] if i["id"] == "cpu"))


if __name__ == "__main__":
    unittest.main()


class FichesAutresSites(unittest.TestCase):
    """Rue du Commerce, mi.com (constructeur Xiaomi) et PC&Co : chacun sa mise en page, un lecteur par famille."""

    def test_rue_du_commerce_lit_la_valeur_sans_classe(self):
        g = parse_fiche_ldlc(_fixture("rdc_fiche_enceintes.html"))
        lignes = dict(sum((x["lignes"] for x in g), []))
        self.assertEqual(lignes["Modèle"], "980-001292")
        self.assertEqual(lignes["Puissance"], "10 W")
        self.assertEqual(lignes["Marque"], "Logitech")                    # lien de filtre retiré, texte gardé

    def test_mi_com_libelle_puis_valeur(self):
        """A24i : un libellé en gras suivi de sa valeur ; c'est ici que se lit le 144 Hz du modèle 2026."""
        g = parse_fiche_mi(_fixture("mi_a24i.html"))
        lignes = dict(sum((x["lignes"] for x in g), []))
        self.assertEqual(lignes["Refresh rate"], "144Hz")
        self.assertEqual(lignes["Response time"], "6ms")
        self.assertEqual(lignes["Static contrast ratio"], "1500:1")      # un « : » sans espace n'est pas un séparateur

    def test_mi_com_lignes_libelle_deux_points_valeur(self):
        """G Pro 27Qi : des lignes « libellé: valeur » rangées sous des titres de groupe."""
        g = parse_fiche_mi(_fixture("mi_gpro.html"))
        self.assertEqual(g[0]["titre"], "Display specifications")
        lignes = dict(sum((x["lignes"] for x in g), []))
        self.assertEqual(lignes["Refresh rate"], "180Hz")
        self.assertEqual(lignes["Resolution"], "2560 × 1440")

    def test_pc_and_co_liste_de_definitions(self):
        g = parse_fiche_pcandco(_fixture("pcandco_fiche_cm.html"))
        lignes = dict(sum((x["lignes"] for x in g), []))
        self.assertEqual(lignes["Version HDMI"], "2.1")
        self.assertEqual(len(lignes), 12)

    def test_une_page_sans_liste_ne_donne_rien(self):
        self.assertEqual(parse_fiche_pcandco("<html><body><p>Erreur</p></body></html>"), [])
        self.assertEqual(parse_fiche_mi("<html><body><p>Erreur</p></body></html>"), [])

    def test_la_source_porte_le_nom_du_site(self):
        for url, fixture, attendu in [("https://www.mi.com/global/product/xiaomi-monitor-a24i-2026/specs/", "mi_a24i.html", "Xiaomi"),
                                      ("https://www.rueducommerce.fr/produit/logitech-z207-34421995", "rdc_fiche_enceintes.html", "Rue du Commerce"),
                                      ("https://pcandco.fr/carte-mere/16125-x.html", "pcandco_fiche_cm.html", "PC&Co")]:
            fetcher, _, _ = make_fetcher({url: _fixture(fixture)})
            f = read_fiche(fetcher, url, TODAY)
            self.assertIsNotNone(f, url)
            self.assertEqual(f["source"], attendu)
            self.assertEqual(f["url"], url)

    def test_un_site_sans_lecteur_reste_non_lu(self):
        url = "https://www.corsair.com/fr/fr/p/memory/x"
        fetcher, _, _ = make_fetcher({url: "<html></html>"})
        self.assertIsNone(read_fiche(fetcher, url, TODAY))

    def test_le_nom_du_produit_ne_vient_que_des_libelles_exacts(self):
        """PC&Co a une ligne « Modèle de contrôleur WLAN » : prise pour le nom, elle faisait refuser la fiche de la carte mère."""
        url = "https://pcandco.fr/carte-mere/16125-x.html"
        fetcher, _, _ = make_fetcher({url: _fixture("pcandco_fiche_cm.html").replace("<dl>", "<dl><dt>Modèle de contrôleur WLAN</dt><dd>MediaTek MT7925</dd>")})
        self.assertIsNotNone(read_fiche(fetcher, url, TODAY, ["b850 a", "neo"]))
