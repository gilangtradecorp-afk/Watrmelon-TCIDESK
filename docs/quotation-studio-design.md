# Quotation Studio × Tradecorp CRM — integration design

Status: agreed with G on 24 Nov 2026 (decisions in §9). Phase 1 built on branch `feature/quote-studio`; see README "Dokumen penawaran".

Changes made while building:
- The signer is the **enquiry's seller** (not whoever opens the page), so an RM or manager printing a quote does not sign it.
- RM terms are stored per region, template **and language** (Bahasa / English), because the layouts are in two languages.
- The payment terms and delivery days stay on each quote (set when the quote is built) and are printed locked; the RM page holds only terms & conditions.
- The studio code in the CRM (`crm/static/quote-studio.js`) is a separate copy from the standalone `quotation-app/app/index.html`; they are not shared.
- Schema change: new columns are added automatically at start-up after a file backup (`add_missing_columns`), instead of Alembic.
Date: 24 Nov 2026

## 1. Goal

Today a quotation is made twice:

- **CRM:** the seller builds the prices in the CRM ("Buat penawaran"), which gives a revision number, the discount approval and a plain ReportLab PDF.
- **Quotation app:** the customer-facing document is made separately, either in Word or Excel or in the new quotation app, which has 7 layouts on the Tradecorp letterhead.

The feature joins the two. **The CRM stays the owner of the numbers**: the line items, discount, PPN, total, revision and approval. **The quotation app (called "Quotation Studio" below) becomes the CRM's document printer**: it opens from a CRM quote with everything filled in, lets the seller choose a layout and edit the wording, and prints the PDF. Nothing is typed twice.

## 2. What exists today (read from the code)

| | Tradecorp CRM (`tradecorp-crm/`) | Quotation app (`quotation-app/app/index.html`) |
|---|---|---|
| Stack | Flask + SQLite, app logins, CSRF on every form | One HTML file, no server, draft saved in the browser |
| Quote data | `Quote`: `enquiry_id`, `rev`, `tpl` (Sale/Rental), `lines` [{item, unit, mode, qty, price}], `subtotal`, `discount_pct`, `ppn_pct`, `total`, `rental_months`, `deposit`, `valid_until`, `payment_terms`, `delivery_days`, `status` (waiting/sent/rejected), `created_by`, `approved_by` | Customer, attention, ref, subject, items [{section, desc, qty, unit, price, note}], VAT %, wording per layout, signer |
| Rules | Discount above `CRM_DISCOUNT_LIMIT` (5%) needs RM approval; price list owned by RMs; numbering `ENQ-…`, revision per enquiry | None: the numbers are typed by hand |
| Output | Basic PDF, no letterhead (`/penawaran/<id>.pdf`) | 7 letterhead layouts, A4 pages, the preview is the PDF |

**Agreed decision 7 in the CRM** ("two templates only, Sale and Rental; project quotes with a BOQ stay with estimators") shapes this design. The studio's layouts are treated as *print layouts* of the two CRM templates, not as new quotation types. The two BOQ layouts are available to Estimators only (see §9, D1).

## 3. How it works for the seller

```
Enquiry ──"Buat penawaran"──► CRM quote rev.N  (prices, discount, approval: unchanged)
                                   │
                                   ├─ status "waiting" (discount needs RM) ─► studio opens as DRAFT, printing blocked
                                   │
                                   └─ status "sent" ──"Cetak dokumen"──► Quotation Studio (inside the CRM)
                                                                          • customer, items, totals filled from rev.N (read-only)
                                                                          • choose layout, edit wording, attention, subject
                                                                          • "Simpan ke CRM"  → layout + wording stored on rev.N
                                                                          • "Save as PDF"    → letterhead PDF
```

1. On the enquiry page, each quote revision gets a **Cetak dokumen** button next to the existing PDF link.
2. The studio opens inside the CRM, already logged in. The header shows `ENQ-SBY-GIL-261124-0007 · Rev.2 · Sale · sent`.
3. **Read-only from the CRM:**
   - customer company and contact
   - lines, quantities and prices
   - discount %, PPN %, subtotal and total
   - validity date
   - rental months and deposit
   - signer, who is the logged-in user

   These fields are locked in the studio. To change a price, the seller makes a new revision in the CRM, so the approval rule cannot be bypassed.
4. **Editable in the studio by the seller:**
   - layout
   - attention, subject and address lines
   - opening paragraph
   - the technical spec, for the spec layout

   **Terms & conditions and payment wording are set by the RM** as standard text per region and template (D5). They print as they are; the seller cannot change them.
5. **Simpan ke CRM** stores the layout and wording on that revision. Reopening it later shows exactly the same document.
6. **Save as PDF** works as it does now, through the browser print dialog. In Phase 2 the CRM produces the file itself and attaches it (§7).
7. Each save writes one line to the enquiry activity log, for example "Dokumen penawaran rev.2 disimpan (layout: Surat penawaran – Bahasa)". Printing does **not** change the enquiry status; `mark_sent` stays where it is.

## 4. Which layouts belong to which CRM template

| Studio layout | CRM Sale | CRM Rental | Notes |
|---|---|---|---|
| 1 · Quotation form (Excel style) | ✔ | ✔ | Rental adds "Periode sewa / Deposit" rows |
| 2 · Offering letter – English | ✔ | ✔ | |
| 3 · Surat penawaran – Bahasa | ✔ (default) | ✔ (default) | |
| 4 · Quotation memo – English | ✔ | – | |
| 5 · Spec & quotation | ✔ | – | Spec text kept per revision |
| 6 · Project BOQ / rekapitulasi | – | – | Estimator role only (D1) |
| 7 · Commercial offer + BOQ | – | – | Estimator role only (D1) |

Layout 3, Surat penawaran – Bahasa, opens by default for both Sale and Rental (D2).

## 5. Data mapping (CRM → studio)

| Studio field | Comes from |
|---|---|
| Company, attention, phone, email | `enquiry.customer.company / contact / phone / email` |
| Address / site | `enquiry.location` |
| Quotation no. / Reff | `{enq_no}-rev{rev}`, the same name the CRM PDF already uses; no separate counter (D6) |
| Date / valid until | `quote.created_at` (local time of the region) / `quote.valid_until` |
| Subject (default) | `"Penawaran " + ("Penjualan" or "Sewa") + " " + enquiry.product` |
| Items | `quote.lines` → `{desc: item, qty, unit, price, note: ""}` |
| Discount | `quote.discount_pct` → a "Diskon x%" row the studio does not have yet |
| VAT | `quote.ppn_pct` |
| Totals | `quote.subtotal`, `quote.total`, **shown as stored, not recalculated** (the CRM applies the discount before PPN, while the studio currently applies VAT to the subtotal) |
| Payment terms | `quote.payment_terms`; delivery as "`delivery_days` hari kerja setelah DP" |
| Terms & conditions | the RM's standard terms for `enquiry.region` + `quote.tpl` (D5) |
| Rental | `quote.rental_months`, `quote.deposit` → terms lines |
| Signer | logged-in user: `name`, `phone`, `email` (new column, D4) |

## 6. Technical design

**Recommended approach: serve the studio from the CRM itself (same site, same login).** The alternative, keeping the studio separate and having it call a CRM API, needs API tokens, cross-site access settings and a second login. That is more code and more risk for no gain.

### 6.1 CRM changes (`tradecorp-crm/`)

| File | Change |
|---|---|
| `crm/models.py` | `Quote`: add `layout = String(20)` and `doc = JSON` (seller wording: attn, subject, intro, spec). `User`: add `email = String(120)`. New table `QuoteTerms` (`region`, `tpl`, `payment`, `terms`, `updated_at`, `updated_by`) for the RM's standard wording. |
| `crm/views/sales.py` | `GET /penawaran/<qid>/dokumen`: check `can_see`, build the JSON from §5, render the studio template. `POST /penawaran/<qid>/dokumen`: check `can_edit`, CSRF, accept only `layout` + the seller wording keys (length-limited plain text), refuse layouts 6–7 unless the user is an Estimator, save, `log(...)`. The old `/penawaran/<qid>.pdf` link is replaced by the studio (D3). `GET/POST /syarat-penawaran`: RM edits the standard terms for their own region, like the price list page. |
| `crm/templates/quote_terms.html` | Page where the RM edits the standard terms per template (Sale / Rental). |
| `crm/views/admin.py`, `admin_users.html` | Email field on user accounts. |
| `crm/templates/quote_doc.html` | The studio page, with the CRM data in `<script type="application/json" id="crm-quote">{{ data\|tojson }}</script>`, the CSRF token in a meta tag, and the letterhead served as a static file instead of embedded. |
| `crm/static/quote-studio.js` / `.css` | The studio code moved out of `index.html`, so the CRM and the standalone file share one copy. |
| `crm/static/letterhead.png` | The new TCI letterhead. |
| `crm/templates/enquiries/detail.html` | "Cetak dokumen" button per revision; a "DRAFT" note while the revision is `waiting`. |
| `tests/test_smoke.py` | sales sees own quote doc (200), other seller's (403), mgmt can view but not save, save writes the activity, waiting quote shows draft, sales cannot save a BOQ layout, sales cannot change the terms, RM can edit only their own region's terms. |

### 6.2 Studio changes (`quotation-app/app/`)

- **CRM mode:** if `#crm-quote` exists, load it instead of the browser draft, lock the CRM-owned fields, hide **New**, and change the save action to **Simpan ke CRM** (a `fetch` POST with the CSRF token).
- **Discount row:** add it to every layout. In CRM mode, use the CRM's `subtotal` and `total` as stored.
- **Rental:** show the period and deposit lines when `tpl` is Rental.
- **Draft watermark:** for `waiting` and `rejected` revisions, show "DRAFT – menunggu persetujuan RM", disable Save as PDF, and block printing with print CSS.
- **Signer from the CRM user:** no hard-coded name, phone or email in the shared code (CRM rule: no real contact details in the repo).
- **Standalone mode:** stays as it is today, for quotes outside the CRM.

### 6.3 Database change

`Quote` gains two nullable columns, `User` gains `email`, and there is one new table, `QuoteTerms`. The CRM currently creates its tables with `create_all`, which creates the new table but does **not** add columns to existing tables. The CRM roadmap item 3, "Alembic before the schema changes with real data", has to be done first, or the three columns are added with a one-time `ALTER TABLE` script and a database backup beforehand (roadmap item 2).

### 6.4 Security

- Same login and roles as the rest of the CRM:
  - sales see their own quotes
  - RMs see and edit their region
  - management can view and print but not save
  - support has no access
- The POST accepts only known wording keys, as plain text with a length limit. The studio already escapes everything it prints.
- No data leaves the company: everything runs on the Surabaya PC, and the studio loads no outside scripts or fonts.

## 7. Phase 2

Because the studio replaces the old ReportLab PDF (D3), this phase is what gives the CRM a stored PDF file again.

**Server-side PDF and auto-attach.** A "Lampirkan PDF" button makes the CRM PC print the document with headless Edge, the same way this app's print test already works. The PDF is attached to the enquiry as an activity file through the existing `save_upload` storage, and can be posted to the enquiry chat channel. The seller then sends the official file and the CRM keeps proof of exactly what was sent.

## 8. Plan and effort

| Step | Work | Estimate |
|---|---|---|
| 1 | Database backup + migration (3 columns, 1 table) | 0.5 day |
| 2 | CRM routes, template, permissions, activity log, old PDF link replaced | 1 day |
| 3 | RM standard-terms page + user email field | 0.5 day |
| 4 | Studio CRM mode: read-only fields and terms, discount row, rental lines, draft watermark, Estimator-only BOQ layouts, server save | 1–1.5 days |
| 5 | Smoke tests + check all layouts print correctly from CRM data | 0.5 day |
| 6 | Phase 2 server PDF + attach | 1 day |

Phase 1 total: about 3.5–4 working days. With phase 2: about 4.5–5.

## 9. Decisions (G, 24 Nov 2026)

| # | Question | Decision |
|---|---|---|
| D1 | BOQ layouts (6, 7) | **Estimators only**, inside the CRM. Sales cannot use them, which keeps CRM decision 7. |
| D2 | Default layout | **Surat penawaran – Bahasa** (layout 3) for both Sale and Rental; the seller can switch. |
| D3 | Old CRM PDF | **Replaced** by the studio document. Phase 2 restores a stored PDF file. |
| D4 | Signer email | **Add an email field** to CRM user accounts; signature shows name, title, mobile and email. |
| D5 | Terms wording | **RM sets standard terms** per region and template; sellers edit only attention, subject, opening paragraph and spec. |
| D6 | Quotation number | **`{enq_no}-rev{rev}`**; no separate running number. |

These should be added to the "Agreed decisions" list in the CRM's `CLAUDE.md` when the feature is built.
