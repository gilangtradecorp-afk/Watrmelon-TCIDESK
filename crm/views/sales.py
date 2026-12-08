"""Penawaran (Sale/Rental + PPN + diskon + PDF) dan daftar harga."""

import io
from datetime import timedelta

from flask import Blueprint, abort, current_app, flash, redirect, render_template, request, send_file, url_for
from flask_login import current_user, login_required

from .. import db
from ..models import Activity, CatalogItem, Enquiry, PriceChange, Quote, QuoteTerms, Request
from ..rules import PO_CHECK, REGIONS, WON_STAGES, to_local
from ..services import (can_edit, can_see, enquiry_query, is_rm_of, log, notify, now, post, region_channel, request_query,
                        rms_of, seller_user, sla, team_channel, team_users, touch)
from .enquiries import get_enquiry

bp = Blueprint("sales", __name__)
LINE_ROWS = 8


def _num(v, default=0.0):
    try:
        return float(str(v).replace(",", "."))
    except (TypeError, ValueError):
        return default


def _int(v):
    v = str(v or "").replace(".", "").replace(",", "").strip()
    return int(v) if v.isdigit() else 0


def compute(lines, discount_pct, ppn_pct):
    subtotal = sum(l["qty"] * l["price"] for l in lines)
    after = round(subtotal * (1 - discount_pct / 100))
    return subtotal, after + round(after * ppn_pct / 100)


@bp.route("/penawaran")
@login_required
def quotes():
    rows = [e for e in enquiry_query(current_user).all() if e.quote]
    rows.sort(key=lambda e: e.quote.created_at or e.received, reverse=True)
    open_enq = [e for e in enquiry_query(current_user).all() if e.is_open]
    return render_template("quotes.html", rows=rows, open_enq=open_enq)


@bp.route("/enquiry/<int:eid>/penawaran", methods=["GET", "POST"])
@login_required
def build(eid):
    e = get_enquiry(eid, edit=True)
    cfg = current_app.config
    tpl = request.values.get("tpl", e.quote.tpl if e.quote else "Sale")
    items = CatalogItem.query.filter(CatalogItem.active.is_(True), CatalogItem.mode.in_((tpl, "Service"))).order_by(
        CatalogItem.category, CatalogItem.item).all()
    if request.method == "POST" and request.form.get("save"):
        f = request.form
        lines, unpriced = [], []
        for i in range(LINE_ROWS):
            qty = _int(f.get(f"qty{i}"))
            if not qty:
                continue
            if f.get(f"cat{i}"):
                c = db.session.get(CatalogItem, int(f[f"cat{i}"]))
                if c:
                    lines.append({"item": c.item, "unit": c.unit, "mode": c.mode, "qty": qty, "price": c.price})
            elif f.get(f"custom{i}", "").strip():
                if _int(f.get(f"price{i}")):
                    lines.append({"item": f[f"custom{i}"].strip() + " (custom)", "unit": "", "mode": tpl, "qty": qty,
                                  "price": _int(f.get(f"price{i}"))})
                else:
                    unpriced.append(f"{qty} x {f[f'custom{i}'].strip()}")
        if unpriced:
            r = Request(enquiry_id=e.id, dept="Estimator", seller_code=e.seller_code, region=e.region,
                        title="Harga item custom untuk penawaran: " + "; ".join(unpriced), status="sent", sent_at=now(), nudges=0)
            db.session.add(r)
            db.session.flush()
            log("Request harga item custom dikirim dari pembuat penawaran.", current_user.name, request=r)
            log(f"Request ke Estimator: harga item custom ({'; '.join(unpriced)}).", current_user.name, e)
            post(team_channel("Estimator"), f"📨 Harga item custom untuk {e.enq_no} dari {e.seller_code}: {'; '.join(unpriced)}",
                 action={"label": "Buka antrean", "url": url_for("hub.board")})
            notify(team_users("Estimator"), f"Harga item custom diminta untuk {e.enq_no}.", url_for("hub.board"))
            db.session.commit()
            flash("Item custom tanpa harga dikirim ke Estimator. Buat penawaran lagi setelah harganya kembali.", "warn")
            return redirect(url_for("enquiries.detail", eid=e.id))
        if not lines:
            flash("Tambahkan minimal satu baris.", "bad")
        else:
            disc = max(0.0, min(100.0, _num(f.get("discount"))))
            ppn = max(0.0, _num(f.get("ppn"), cfg["PPN_PCT"]))
            sub, total = compute(lines, disc, ppn)
            rev = (e.quote.rev if e.quote else 0) + 1
            needs_rm = disc > cfg["DISCOUNT_LIMIT"] and not is_rm_of(current_user, e.region)
            q = Quote(enquiry_id=e.id, rev=rev, tpl=tpl, lines=lines, subtotal=sub, discount_pct=disc, ppn_pct=ppn,
                      total=total, rental_months=_int(f.get("months")) or None if tpl == "Rental" else None,
                      deposit=_int(f.get("deposit")) or None if tpl == "Rental" else None,
                      valid_until=(to_local(now(), e.tz) + timedelta(days=cfg["QUOTE_VALID_DAYS"])).date(),
                      payment_terms=f.get("payment_terms", "").strip() or cfg["PAYMENT_TERMS"],
                      delivery_days=_int(f.get("delivery_days")) or None,
                      status="waiting" if needs_rm else "sent", created_at=now(), created_by=current_user.name)
            db.session.add(q)
            if needs_rm:
                log(f"Penawaran rev.{rev} ({tpl}) dibuat, diskon {disc:g}% di atas batas {cfg['DISCOUNT_LIMIT']:g}%: "
                    f"menunggu RM.", current_user.name, e)
                db.session.flush()
                post(region_channel(e.region), f"💸 Penawaran {e.enq_no} rev.{rev} diskon {disc:g}% menunggu persetujuan RM.",
                     action={"label": "Buka kontrol region", "url": url_for("dash.region")})
                notify(rms_of(e.region), f"Penawaran {e.enq_no} rev.{rev} butuh persetujuan diskon.", url_for("dash.region"))
                flash("Diskon di atas batas: penawaran menunggu persetujuan RM.", "warn")
            else:
                mark_sent(e, q)
                flash("Penawaran disimpan dan ditandai terkirim.", "ok")
            db.session.commit()
            return redirect(url_for("enquiries.detail", eid=e.id))
    return render_template("quote_build.html", e=e, tpl=tpl, items=items, rows=range(LINE_ROWS),
                           ppn=cfg["PPN_PCT"], limit=cfg["DISCOUNT_LIMIT"], valid=cfg["QUOTE_VALID_DAYS"],
                           terms=cfg["PAYMENT_TERMS"], delivery=cfg["DELIVERY_DAYS"])


def mark_sent(e, q):
    e.stage, e.status = "Quote sent", "Ongoing"
    if not e.contacted_at:
        e.contacted_at = now()
    touch(e)
    log(f"Penawaran rev.{q.rev} ({q.tpl}) terkirim: Rp {q.total:,}".replace(",", ".") + ".", current_user.name, e)


@bp.route("/penawaran/<int:qid>/setujui", methods=["POST"])
@login_required
def approve(qid):
    q = db.session.get(Quote, qid) or abort(404)
    if not is_rm_of(current_user, q.enquiry.region) or q.status != "waiting":
        abort(403)
    q.status, q.approved_by = "sent", current_user.name
    mark_sent(q.enquiry, q)
    log(f"Diskon {q.discount_pct:g}% di rev.{q.rev} disetujui RM.", current_user.name, q.enquiry)
    notify([seller_user(q.enquiry.seller_code)], f"Diskon penawaran {q.enquiry.enq_no} disetujui.",
           url_for("enquiries.detail", eid=q.enquiry_id))
    db.session.commit()
    flash("Penawaran disetujui.", "ok")
    return redirect(url_for("dash.region"))


@bp.route("/penawaran/<int:qid>/tolak", methods=["POST"])
@login_required
def reject(qid):
    q = db.session.get(Quote, qid) or abort(404)
    if not is_rm_of(current_user, q.enquiry.region) or q.status != "waiting":
        abort(403)
    q.status = "rejected"
    log(f"Diskon {q.discount_pct:g}% di rev.{q.rev} ditolak RM. Buat revisi baru.", current_user.name, q.enquiry)
    notify([seller_user(q.enquiry.seller_code)], f"Diskon penawaran {q.enquiry.enq_no} ditolak RM.",
           url_for("enquiries.detail", eid=q.enquiry_id))
    db.session.commit()
    flash("Penawaran ditolak.", "ok")
    return redirect(url_for("dash.region"))


@bp.route("/penawaran/<int:qid>.pdf")
@login_required
def pdf(qid):
    """Link lama: PDF polos diganti dokumen Quotation Studio (keputusan D3)."""
    return redirect(url_for("sales.document", qid=qid))


# ---------------------------------------------------------------- dokumen penawaran (Quotation Studio)
LAYOUTS = {"1": "Quotation form (Excel style)", "2": "Offering letter – English", "3": "Surat penawaran – Bahasa",
           "4": "Quotation memo – English", "5": "Spec & quotation", "6": "Project BOQ / rekapitulasi",
           "7": "Commercial offer + BOQ"}
LAYOUT_LANG = {"1": "id", "2": "en", "3": "id", "4": "en", "5": "en", "6": "id", "7": "en"}
TPL_LAYOUTS = {"Sale": ("1", "2", "3", "4", "5"), "Rental": ("1", "2", "3")}
BOQ_LAYOUTS = ("6", "7")
DEFAULT_LAYOUT = "3"
DOC_FIELDS = {"attn": 120, "subject": 200, "address": 300, "customerId": 40, "project": 200, "incoterms": 40,
              "shipVia": 60, "comments": 200, "intro": 2000, "spec": 6000}


def is_estimator(u):
    return u.role == "support" and u.team == "Estimator"


def layouts_for(u, q):
    """Layout yang boleh dipilih user ini untuk penawaran ini. BOQ hanya untuk Estimator (keputusan D1)."""
    out = list(TPL_LAYOUTS.get(q.tpl, ("3",)))
    if is_estimator(u) or u.role == "admin":
        out += BOQ_LAYOUTS
    return out


def can_save_doc(u, e):
    return can_edit(u, e) or (is_estimator(u) and can_see(u, e))


def signer_of(e):
    s = seller_user(e.seller_code) or current_user
    title = f"Regional Head {s.region}" if s.role == "rm" else "Sales & Marketing PT Tradecorp Indonesia"
    return {"sName": s.name, "sTitle": title, "sMobile": s.phone or "", "sEmail": s.email or ""}


def doc_state(q, e):
    """Data penawaran dalam bentuk yang dipakai studio. Angka dari CRM, dikunci di studio."""
    doc = q.doc or {}
    created = to_local(q.created_at or now(), e.tz).date()
    after = round(q.subtotal * (1 - q.discount_pct / 100))
    rental = q.tpl == "Rental"
    rp = lambda n: "Rp " + f"{round(n or 0):,}".replace(",", ".")
    extra = {"id": [], "en": []}
    if rental:
        extra["id"].append(f"Periode sewa {q.rental_months or '-'} bulan, deposit {rp(q.deposit)}. "
                           "Unit dikembalikan dalam kondisi baik; kerusakan ditagihkan.")
        extra["en"].append(f"Rental period {q.rental_months or '-'} months, deposit {rp(q.deposit)}. "
                           "Units are returned in good condition; damage is charged.")
    pay = {"id": q.payment_terms or "", "en": q.payment_terms or ""}
    if q.delivery_days:
        pay["id"] += f". Pengiriman {q.delivery_days} hari kerja setelah DP diterima."
        pay["en"] += f". Delivery {q.delivery_days} working days after down payment."
    terms = {t.lang: t.terms for t in QuoteTerms.query.filter_by(region=e.region, tpl=q.tpl).all() if t.terms.strip()}
    sections = doc.get("sections") or []
    state = {
        "model": q.layout or DEFAULT_LAYOUT,
        "company": e.customer.company, "address": doc.get("address", e.location or ""),
        "attn": doc.get("attn", e.customer.contact or ""), "email": e.customer.email or "", "phone": e.customer.phone or "",
        "customerId": doc.get("customerId", ""), "project": doc.get("project", ""),
        "date": created.isoformat(), "validDays": (q.valid_until - created).days if q.valid_until else 14,
        "ref": f"{e.enq_no}-rev{q.rev}",
        "subject": doc.get("subject", f"Penawaran {'Penjualan' if q.tpl == 'Sale' else 'Sewa'} {e.product or ''}".strip()),
        "incoterms": doc.get("incoterms", "EXW"), "shipVia": doc.get("shipVia", ""), "top": q.payment_terms or "",
        "comments": doc.get("comments", "Purchase" if q.tpl == "Sale" else "Rental"),
        "taxRate": q.ppn_pct, "other": 0,
        "items": [{"section": sections[i] if i < len(sections) else "", "desc": l["item"], "qty": l["qty"],
                   "unit": l.get("unit") or "unit", "price": l["price"], "note": ""} for i, l in enumerate(q.lines or [])],
        **signer_of(e),
    }
    crm = {"enq_no": e.enq_no, "rev": q.rev, "tpl": q.tpl, "status": q.status,
           "subtotal": q.subtotal, "discount_pct": q.discount_pct, "disc": q.subtotal - after, "after": after,
           "tax": q.total - after, "total": q.total,
           "intro": doc.get("intro"), "spec": doc.get("spec"), "payment": pay, "terms": terms, "extra": extra,
           "lang": LAYOUT_LANG, "layouts": layouts_for(current_user, q), "boq": list(BOQ_LAYOUTS),
           "can_save": can_save_doc(current_user, e), "save_url": url_for("sales.document", qid=q.id),
           "back_url": url_for("enquiries.detail", eid=e.id)}
    return state, crm


@bp.route("/penawaran/<int:qid>/dokumen", methods=["GET", "POST"])
@login_required
def document(qid):
    q = db.session.get(Quote, qid) or abort(404)
    e = q.enquiry
    if not can_see(current_user, e):
        abort(403)
    if request.method == "POST":
        if not can_save_doc(current_user, e):
            abort(403)
        data = request.get_json(silent=True) or {}
        layout = str(data.get("layout", ""))
        if layout not in layouts_for(current_user, q):
            return {"ok": False, "error": "Layout ini tidak boleh dipakai untuk penawaran ini."}, 400
        raw = data.get("doc") if isinstance(data.get("doc"), dict) else {}
        doc = {k: str(raw[k])[:n] for k, n in DOC_FIELDS.items() if isinstance(raw.get(k), str)}
        if layout in BOQ_LAYOUTS and isinstance(raw.get("sections"), list):
            doc["sections"] = [str(s)[:80] for s in raw["sections"][:len(q.lines or [])]]
        elif (q.doc or {}).get("sections"):
            doc["sections"] = q.doc["sections"]   # bagian BOQ dari Estimator tidak hilang saat sales menyimpan
        q.layout, q.doc = layout, doc
        log(f"Dokumen penawaran rev.{q.rev} disimpan (layout: {LAYOUTS[layout]}).", current_user.name, e)
        db.session.commit()
        return {"ok": True}
    state, crm = doc_state(q, e)
    return render_template("quote_doc.html", state=state, crm=crm, e=e, q=q)


# ---------------------------------------------------------------- syarat & ketentuan standar (RM)
@bp.route("/syarat-penawaran", methods=["GET", "POST"])
@login_required
def terms():
    if current_user.role not in ("rm", "admin"):
        abort(403)
    region = current_user.region if current_user.role == "rm" else request.values.get("region", "SBY")
    if region not in REGIONS:
        abort(404)
    if request.method == "POST":
        for tpl in ("Sale", "Rental"):
            for lang in ("id", "en"):
                text = request.form.get(f"{tpl}_{lang}", "").strip()[:4000]
                t = QuoteTerms.query.filter_by(region=region, tpl=tpl, lang=lang).first()
                if t is None:
                    if not text:
                        continue
                    t = QuoteTerms(region=region, tpl=tpl, lang=lang)
                    db.session.add(t)
                if t.terms != text:
                    t.terms, t.updated_at, t.updated_by = text, now(), current_user.name
        db.session.commit()
        flash(f"Syarat penawaran region {region} disimpan.", "ok")
        return redirect(url_for("sales.terms", region=region))
    rows = {(t.tpl, t.lang): t for t in QuoteTerms.query.filter_by(region=region).all()}
    return render_template("quote_terms.html", region=region, rows=rows, regions=REGIONS)


# ---------------------------------------------------------------- order (PO)
@bp.route("/order")
@login_required
def orders():
    rows = [e for e in enquiry_query(current_user).all() if e.status == "Won"]
    rows.sort(key=lambda e: (WON_STAGES.index(e.stage) if e.stage in WON_STAGES else 0, e.last_update))
    return render_template("orders.html", rows=rows, WON_STAGES=WON_STAGES, n_check=len(PO_CHECK))


# ---------------------------------------------------------------- ekspor Excel
@bp.route("/ekspor.xlsx")
@login_required
def export():
    if current_user.role not in ("rm", "mgmt", "admin"):
        abort(403)
    from openpyxl import Workbook
    from openpyxl.styles import Font
    from ..rules import fmt_hours

    E = enquiry_query(current_user).all()
    loc = lambda t: to_local(t, current_user.tz).replace(tzinfo=None) if t else None
    wb = Workbook()
    ws = wb.active
    ws.title = "Enquiry"
    ws.append(["Nomor", "Region", "Sales", "Pemilik awal", "Diterima", "Sumber", "Pelanggan", "Kontak", "Lini", "Tipe",
               "Produk", "Lokasi", "Jumlah", "Status", "Tahap", "Tier", "Skor", "Skor awal", "Kontak pertama",
               "SLA", "Alasan kalah", "Alasan tidak prospek", "Penawaran terakhir (Rp)", "Nomor PO", "Nilai PO (Rp)",
               "Update terakhir"])
    for e in E:
        s = sla(e)
        ws.append([e.enq_no, e.region, e.seller_code, e.first_owner, loc(e.received), e.source, e.customer.company,
                   e.customer.contact, e.line, e.type, e.product, e.location, e.qty, e.status, e.stage, e.tier, e.score,
                   e.intake_score, loc(e.contacted_at), s["t"] if e.is_open else "", e.loss_reason, e.close_reason,
                   e.quote.total if e.quote else None, e.po_number, e.po_value, loc(e.last_update)])
    ws2 = wb.create_sheet("Request")
    ws2.append(["Nomor ENQ", "Region", "Sales", "Tim", "Kebutuhan", "Urgent", "Status", "Dikirim", "Diterima",
                "Target", "Selesai", "Colekan", "Alasan"])
    for r in request_query(current_user).all():
        ws2.append([r.enquiry.enq_no, r.region, r.seller_code, r.dept, r.title, "Ya" if r.urgent else "", r.status,
                    loc(r.sent_at), loc(r.accepted_at), loc(r.due), loc(r.returned_at), r.nudges, r.reason])
    ws3 = wb.create_sheet("Penawaran")
    ws3.append(["Nomor ENQ", "Rev", "Template", "Subtotal", "Diskon %", "PPN %", "Total", "Status", "Dibuat", "Oleh"])
    for e in E:
        for q in e.quotes:
            ws3.append([e.enq_no, q.rev, q.tpl, q.subtotal, q.discount_pct, q.ppn_pct, q.total, q.status,
                        loc(q.created_at), q.created_by])
    for sheet in (ws, ws2, ws3):
        for c in sheet[1]:
            c.font = Font(bold=True)
        sheet.freeze_panes = "A2"
        for col in sheet.columns:
            width = max(len(str(c.value or "")) for c in col[:200])
            sheet.column_dimensions[col[0].column_letter].width = min(45, max(10, width + 2))
            for c in col[1:]:
                if hasattr(c.value, "hour"):
                    c.number_format = "dd-mm-yyyy hh:mm"
                elif isinstance(c.value, int) and c.value > 100000:
                    c.number_format = "#,##0"
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    scope = current_user.region or "semua-region"
    return send_file(buf, download_name=f"crm-{scope}-{to_local(now(), current_user.tz):%Y%m%d}.xlsx",
                     mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


# ---------------------------------------------------------------- daftar harga
@bp.route("/daftar-harga", methods=["GET", "POST"])
@login_required
def catalog():
    can_edit = current_user.role in ("rm", "admin")
    if request.method == "POST":
        if not can_edit:
            abort(403)
        f = request.form
        if f.get("id"):
            c = db.session.get(CatalogItem, int(f["id"])) or abort(404)
            new = _int(f.get("price"))
            if new and new != c.price:
                db.session.add(PriceChange(item_id=c.id, old=c.price, new=new, t=now(), who=current_user.name))
                c.price = new
            c.active = "active" in f
            c.updated_at, c.updated_by = now(), current_user.name
            flash(f"{c.item} disimpan.", "ok")
        else:
            if not f.get("item", "").strip() or not _int(f.get("price")) or f.get("mode") not in ("Sale", "Rental", "Service"):
                flash("Isi nama item, mode, dan harga.", "bad")
                return redirect(url_for("sales.catalog"))
            c = CatalogItem(item=f["item"].strip(), category=f.get("category", "").strip(), mode=f["mode"],
                            price=_int(f["price"]), unit=f.get("unit", "").strip(), active=True,
                            updated_at=now(), updated_by=current_user.name)
            db.session.add(c)
            flash(f"{c.item} ditambahkan.", "ok")
        db.session.commit()
        return redirect(url_for("sales.catalog"))
    items = CatalogItem.query.order_by(CatalogItem.mode, CatalogItem.category, CatalogItem.item).all()
    hist = PriceChange.query.order_by(PriceChange.id.desc()).limit(30).all()
    names = {c.id: c.item for c in items}
    return render_template("catalog.html", items=items, hist=hist, names=names, can_edit=can_edit)
