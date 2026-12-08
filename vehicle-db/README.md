# Catalogue véhicules — CARLAB Atelier

Base de données véhicules (marques + modèles) collectée depuis des **sources ouvertes**, priorisée sur le **park automobile algérien**.

## Fichiers

| Fichier | Contenu |
|---|---|
| `vehicles_dz.csv` | **Catalogue prioritaire Algérie** — 6 701 entrées, 40 marques réellement en circulation en Algérie |
| `vehicles_master.csv` | Catalogue complet — 18 310 entrées, 714 marques (monde), avec colonne `market` |
| `raw/` | Fichiers d'origine par source (non modifiés) |
| `work/` | Scripts Node de collecte/contrôle (rejouables) |

## Format CSV

Colonnes (séparateur virgule, UTF-8) :

- `make` — marque
- `model` — modèle
- `years` — plage d'années de production quand connue (ex. `2001-2022`), vide sinon
- `source` — sources ayant fourni cette paire (séparateur `;`)
- `market` — `dz` = marque du park algérien, `other` = reste *(colonne présente seulement dans `vehicles_master.csv`)*

## Sources

| Source | Couverture | Paire (make+modèle) | Licence | Attribution |
|---|---|---|---|---|
| [VehiclesDB](https://vehiclesdb.com) | voitures + utilitaires (agrège KBA, DGT, DfT, RDW…) | 7 615 | CC-BY-4.0 | « Vehicle data by VehiclesDB » + lien |
| EPA fueleconomy.gov | US, avec années (1984 → 2026) | 5 769 | Domaine public (US Gov) | — |
| gor3a makes-models (GitHub) | mondial, avec années | 3 638 | non confirmée | à vérifier |
| elyesder csvdata (GitHub) | mondial, avec motorisations/années | 3 540 | non confirmée | à vérifier |
| NHTSA vPIC | US | 2 770 | Domaine public (US Gov) | — |
| Wikipédia (listes par constructeur) | marques DZ absentes ailleurs (Gonow, Higer, Kaiyi, Lifan, SNVI, Soueast) | 150 | CC BY-SA | citer la page |
| Wikidata (SPARQL) | complément marques DZ | 86 | CC0 | — |

> Les deux datasets GitHub (`gor3a`, `elyesder`) n'ont pas de licence confirmée : **usage personnel OK**, à clarifier avant toute diffusion publique.

## Marques couvertes côté Algérie (`market = dz`)

BAIC, BYD, Chery, Chevrolet, Citroën, Dacia, DFSK, Dodge, FAW, Fiat, Ford, Geely, GMC, Gonow, Higer, Hyundai, Isuzu, JAC, Jeep, Jetour, Kaiyi, Kia, Lifan, Mazda, MG, Mitsubishi, Mitsubishi Fuso, Nissan, Opel, Peugeot, Piaggio, Renault, SEAT, Škoda, SNVI, Soueast, SsangYong, Suzuki, Toyota, Volkswagen.

Sont inclus les **classiques encore en circulation** : Peugeot 205/305/404/405/504/505, Renault 4/5/9/12/19/21/Express, Fiat Uno/128, Seat Ibiza, Kia Pride, Hyundai Getz, etc.

## Vérification (échantillon type du park algérien)

`node work/check_sample.js` → **OK** : Clio, Symbol, Kangoo, 208, 301, Sandero, Logan, Duster, Doblo, Golf, Octavia, Hilux, Picanto, Atos, i10, Spark, Tiggo, QQ, MG3, ZS, H1… tous présents.

`node work/check_control.js` → couverture complète, 1 seule remarque : le **Hyundai H1** est enregistré sous son nom actuel **« Grand Starex »** (même véhicule).

## Notes & limites

- **Accents** : certaines entrées gardent l'orthographe d'origine (ex. Fiat **Doblò** au lieu de « Doblo », SEAT, Škoda, Citroën). Au moment d'intégrer l'autocomplétion dans l'app, prévoir une normalisation insensible aux accents.
- **Années** : `years` est renseigné pour ~10 600 des 18 310 entrées ; vide ailleurs.
- **Marques absentes** (imports présents en Algérie mais hors liste curatée) : Mercedes-Benz (Sprinter/Vito), BMW, Audi, Land Rover, Volvo — à ajouter si besoin.
- Les motos, cyclos et bus ont été exclus de `vehiclesdb`.
