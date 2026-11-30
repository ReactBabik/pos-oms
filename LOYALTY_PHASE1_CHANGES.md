# Loyalty Phase 1: Admin design changes (v3.2)

**v3.2:** fraud score removed; points valid one year from the earning date (e.g. 7 Dec 2026 → 7 Dec 2027), shown in a new Ledger "Expires On" column, and validity is read-only in Settings; blacklisting blocks all loyalty benefits (app stays usable); Finance is view only, with a start date, end date and report download.

These are loyalty features added to the POS Admin prototype. The theme and layout are unchanged, except the Finance tab, which uses a neutral corporate style. All loyalty data is sample data stored in the browser. In production, every balance change updates the grower's balance in the Cropwise Grower app in real time.

## Screens

| Area | What it does |
|---|---|
| Loyalty → Overview | Existing KPIs, plus outstanding liability (PKR), new enrollments, points expiring in 30 days, open fraud cases, average basket size and repeat purchase rate. The header shows the active program. |
| Loyalty → Ledger | Full audit log: Grower ID, type (earn / redeem / adjust / expire), channel (Online / POS / Admin), order / sale ID, product, SKU, qty × price, cart value, points, franchise, lat/long, user |
| Loyalty → Members | Grower ID, province / district / tehsil / village, earned, redeemed, adjusted, expired, balance, expiring in 30 days, blacklist status |
| Loyalty → Adjustments | The admin adds or deducts points by mobile number (manual credit, manual debit, correction, return reversal), with an optional note. It applies immediately; there is no approval step. Returns processed at a franchise are reversed automatically and listed here with the franchise name. A return can't be reversed twice. |
| Loyalty → Risk & Fraud | Fraud cases with status (Open / Under review / Closed), dashboard alert, blacklist from a case, and the blacklist manager (reason, unblock log) |
| Loyalty → Reports | 10 reports with date range, preview and CSV export: Daily Loyalty Summary, Master Loyalty, Transaction Ledger, Franchise Ledger, Product Performance, Loyalty Program Performance, Point Adjustment, Points Expiry, Fraud, Blacklist |
| **Loyalty → Finance** | View only, for the Finance team. Per franchise for the chosen start and end date: franchise details, products sold, points allocated and points redeemed. Includes search, zone / region filters, sorting, pagination, totals, a product-wise detail panel, and summary and product-wise CSV downloads. No statuses or actions. |
| Settings → Loyalty Program | Product Points & Eligibility: catalogue picker (SKU), Eligible switch, points per unit, and a rule for unlisted products (standard rate or no points). Only one program is active at a time. |
| Settings → Fraud Rules & Controls | Max redemptions per day, high-value redemption, repeated returns after earning, dashboard alerts |
| Online Orders → Order details | Loyalty Points panel: points per line, credited on delivery, none if cancelled, blocked if blacklisted |
| POS → Redeem Loyalty Code | Enter or scan a 6-digit code to see the grower, points and discount, then confirm. Used, expired and blacklisted codes are rejected. |
| Sales → Return dialog | Reverses the points earned on the returned items and logs it in Adjustments as a franchise return |

## Files

- `src/app/utils/loyaltyStore.ts`, `src/app/utils/financeStore.ts`: sample data
- `src/app/components/LoyaltyAdjustments.tsx`, `LoyaltyRisk.tsx`, `LoyaltyReports.tsx`, `LoyaltyFinance.tsx`, `LoyaltyLedgerMembers.tsx`, `LoyaltySettingsParts.tsx`, `LoyaltyTouchpoints.tsx`: new
- `LoyaltyModule.tsx`, `SettingsModule.tsx`, `OrderManagementSystem.tsx`, `OrderReturnDialog.tsx`, `POSMain.tsx`: edited

## Demo values

- Mobile numbers for Adjustments: `0300-1234567`, `0312-9876543`
- Redemption codes on POS: `482913` valid · `111111` already used · `909090` expired · `555123` blacklisted

## Run

```bash
npm install
npm run dev
```
