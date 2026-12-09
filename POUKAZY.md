# Dárkové poukazy (vánoční akce 2026)

## Jak to funguje
1. Návštěvník na `/poukaz` vyplní objednávku. Uloží se do D1 jako `pending` s VS ve tvaru `RRMM` + 4 číslice.
2. Zobrazí se mu stránka s QR platbou (`/poukaz/objednavka/[token]`). Současně odejde e-mail č. 1 zákazníkovi a notifikace na `ADMIN_NOTIFY_EMAIL`.
3. V `/admin` porovnáš VS s výpisem v George a klikneš na **Potvrdit platbu**. Vygenerují se PDF poukazy a odejde e-mail č. 2.
4. U vstupu naskenuješ QR kód z poukazu. Otevře se `/admin/poukaz/[kód]`, kde klikneš na **Označit jako použitý**. Poukaz pak nejde použít podruhé.

Nezaplacené objednávky starší než 7 dní se v adminu ukazují jako **Propadlé**. Mažou se ručně tlačítkem.

## Kde co je
| Co | Soubor |
|---|---|
| Cena, termíny, účet, prodávající | `src/config/poukaz.ts` |
| E-mail pro notifikace | `src/config/poukaz.server.ts` |
| DB schéma | `migrations/0001_poukazy.sql` |
| Logika (IBAN, SPAYD, QR, PDF, e-maily, DB) | `src/lib/poukaz/` |
| Snackbar / blok pod přednáškami / poukaz | `src/components/PromoSnackbar.tsx`, `GiftVoucherCta.tsx`, `voucher/Voucher.tsx` |
| Grafika a podklad poukazu | `assets/poukaz/predloha.png` → `scripts/render-voucher-png.mjs` → `public/poukaz/` |

### Grafika poukazu
Grafika vychází z `assets/poukaz/predloha.png`, snímku celého poukazu s malovanou ilustrací. Skript `node scripts/render-voucher-png.mjs` (`npm run voucher:art`) z něj vyřízne poukaz, rohy nechá bílé a pravou textovou část vybílí. Výsledkem jsou soubory `public/poukaz/podklad-<otisk>.jpg` (web + PDF) a `og-<otisk>.png`. Jejich názvy zapíše skript do `src/lib/poukaz/voucherAssets.ts`. Otisk v názvu zajišťuje, že nová grafika má vždy novou adresu a Cloudflare ani prohlížeč neukážou starou verzi z cache (zmenšené obrázky se cachují 4 h). Jméno, věnování, kód a QR se pak kreslí živě přes podklad. Pozice, velikosti písma a barvy jsou změřené z předlohy a uložené v `src/lib/poukaz/voucherLayout.ts` (společné pro web i PDF). Věnování má nejvýš 150 znaků (běžně 4 řádky). Řádky počítá `voucherTextLayout()` stejně pro web i PDF; delší text posune blok „Vstup na…“ níž, případně zmenší písmo, takže nic nepřekryje QR kód. Šířky písmen jsou v `fontMetrics.ts` (`node scripts/gen-font-metrics.mjs`). Při nové předloze ji stačí nahradit, případně upravit `CROP` ve skriptu a hodnoty ve `voucherLayout.ts`.

Každý poukaz má vlastní věnování (`vouchers.dedication`, migrace 0002). Kontaktní e-mail a notifikace: `cyklohomeless@gmail.com` (`SELLER.email`, `ADMIN_NOTIFY_EMAIL`). Odesílatel zůstává `poukazy@cyklohomeless.cz`, adresa z Gmailu jako odesílatel nejde.

## Spuštění (jednou)
```bash
npx wrangler d1 create cyklohomeless-db          # database_id → wrangler.jsonc
npx wrangler d1 migrations apply cyklohomeless-db --remote
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET            # např. openssl rand -base64 32
npx wrangler email sending enable cyklohomeless.cz
npm run deploy
```

Lokálně:
- `npm run db:migrate:local` a pak `npm run preview`.
- Hesla jsou v `.dev.vars` (není v gitu).
- E-maily se lokálně neodesílají, wrangler je uloží do `.wrangler/tmp/email/` (cesty vypíše do konzole).

## Přednášky
Termíny jsou v `src/data/talks.ts`: tabulka na `/prednasky` a podstránka `/prednasky/<slug>` s plakátem. Plakáty patří do `public/plakaty/`.
