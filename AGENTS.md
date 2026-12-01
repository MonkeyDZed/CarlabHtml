# CARLAB Atelier - Agent Guide

## Structure
Single-file HTML application (`carlab-atelier.html`) with embedded CSS and JavaScript. No build step, no tests, no backend—runs directly in any modern browser.

## Data Storage
- **Key**: `carlab_v1` in `localStorage` (+ `carlab_v1_ver` version marker, `carlab_backup_enabled` flag)
- **Version**: `DATA_VERSION = "3"` — changing it does NOT reset data. It triggers the one-time migration at load (guarded by `carlab_v1_ver`): currently backfills `clients`/`vehicles` from existing orders, then re-persists. Initial render is unconditional.
- **Schema evolution rule**: to add a collection, add defaults to (1) `let S={...}`, (2) the SEED branch literal, (3) the import literal; migrate in the load block keyed on `storedVer !== DATA_VERSION`. Never reset user data.
- **Export/Import**: Via UI buttons (JSON file download/upload). Backups without `clients`/`vehicles` are auto-backfilled on import.

## Cash Flow Logic (Trésorerie Tab)

### Key Formulas
- **`comm(o)`**: Commission per order = `(price * rate) / 100` (if Payé) or `(amountPaid * rate) / 100` (if Partiellement payé)
- **`due(k,id)`**: What person owes
  - Mechanic: `commissions - apprentice_parts_already_deducted - payouts_made`
  - Apprentice: `wage_accumulated - payouts_received`

### Cash KPIs
```
Enc = sum(paid orders prices) + sum(partially paid amounts)
Cm = commissions mécaniciens = sum(comm())
Mp = parts mécaniciens vers apprentis = sum(daily_rate * 0.5 for each apprentice day)
Sal = salaires apprentis = sum(apprentice daily rates)
Payouts = total registered payouts (primes/montants versés mécano ou apprenti)
Reste atelier = enc - cm + mp - sal - payouts
```

**Formule correcte :** `Reste atelier = enc - cm + mp - sal - payouts`
- Revient à `enc - cm - (sal - mp) - payouts`
- `sal - mp` = part du garage (50% du tarif jour), déjà déduite
- `payouts` = primes et versements enregistrés dans l'onglet Trésorerie (mécano ou apprenti)
- Exemple : ordre 20 000 DA, mécanicien 35%, apprenti 1 200 DA, payout = 0 → reste atelier 12 400 DA

### Apprentice Work Days
- `days` record: `{rate: daily_rate, mechPart: daily_rate * 0.5, mechId: "assigned_mechanic"}`
- 50% of apprentice's daily rate is auto-deducted from the assigned mechanic's commission
- The workshop pays the apprentice directly

### Partage des Recettes (Logique métier)
Lorsqu'un apprenti travaille avec un mécanicien :

1. **Part du mécanicien vers l'apprenti** (déduite de la commission) : 50% du tarif journalier de l'apprenti (`mechPart = rate * 0.5`)
2. **Part du garage** : Les 50% restants sont prélevés du "Reste atelier" via la formule

**Exemple concret** :
- Apprenti tarif = 1000 DA/jour
- Mécanicien commission ordre = 900 DA
- Si apprenti travaille ce jour :
  - `mechPart = 500 DA` (déduit de la commission mécanicien)
  - Mécanicien reçoit : `900 - 500 = 400 DA`
  - Apprenti reçoit : `1000 DA` (salaire complet)
  - Garage paie : `500 DA` (la partie `sal - mechPart` dans la formule)

## Data Model
```
mechanics:  {id, name, rate}          // % commission per order
orders:     {id, date, plate, vehicle, client, type, price, mechId, rate, status, amountPaid}
apprentices:{id, name, daily, mechId} // daily rate, optional assigned mechanician
payouts:    {id, mechId?, apprId?, amount, date, note}   // payments made
days:       {id, apprId, date, rate, mechId, mechPart}   // check-in records
clients:    {id, name, phone}          // répertoire: auto-fed by orders, rename cascades into orders
vehicles:   {id, plate, model, clientId} // répertoire: plate is the strong key
```

## Répertoire (Clients / Véhicules)
- Registry auto-fed by order saves (`upsertClient`/`upsertVehicle`): first registration wins; corrections go through the Répertoire tab.
- Matching: `norm()` = trim + lowercase + collapse spaces (client names, models); `nplate()` = uppercase, strip spaces/dashes (plates). Répertoire stats match orders' free text via these keys.
- Renames cascade into past orders (client name; vehicle model/plate via Répertoire buttons). Editing an order renames the registry entry only when the old name has no other order (orphan-rename, no duplicates).
- Order form: datalists (client, model, plate). Typing a known plate autofills vehicle + client; a known model autofills the plate only when the match is unique.

## Testing
1. Open `carlab-atelier.html` in a browser
2. Data auto-loads on first visit
3. Navigate tabs: Orders, History, Team, Répertoire, Cash