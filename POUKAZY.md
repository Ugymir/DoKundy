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
| Ilustrace a podklad poukazu | `scripts/generate-voucher-art.mjs`, `scripts/render-voucher-png.mjs` → `public/poukaz/` |

### Výměna ilustrace
Poukaz je bílý (tisk), vlevo kreslená ilustrace nás dvou s vánočními čepicemi. Nahraď `public/poukaz/ilustrace.svg` (poměr 500 : 740, světlé pozadí) a spusť `node scripts/render-voucher-png.mjs`. Ten přegeneruje `podklad.jpg` (web + PDF) a `og.png`. Výchozí kreslenou ilustraci znovu vygeneruje `npm run voucher:art`.

Každý poukaz má vlastní věnování (`vouchers.dedication`, migrace 0002). Kontaktní e-mail a notifikace: `cyklohomeless@gmail.com` (`SELLER.email`, `ADMIN_NOTIFY_EMAIL`); odesílatel zůstává `poukazy@cyklohomeless.cz`, Gmail adresa jako odesílatel nejde.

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
