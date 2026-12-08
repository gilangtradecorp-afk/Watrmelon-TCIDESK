from flask import request
from flask_login import current_user

from .rules import DEFAULT_TZ, KYC, PO_CHECK, ROLES, REGIONS, fmt_hours, to_local

MON = "Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des".split()

# Ikon menu (path SVG garis, 24x24) per endpoint.
NAV_ICON = {
    "dash.region": "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    "dash.mgmt": "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    "dash.desk": "M3 7h18v12H3zM8 7V4h8v3",
    "enquiries.index": "M5 3h10l4 4v14H5zM9 12h6M9 16h6",
    "hub.board": "M7 7h10l-3-3M17 17H7l3 3",
    "sales.quotes": "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
    "sales.orders": "M3 6h18l-2 9H6zM6 6 5 3H2M9 20h.01M17 20h.01",
    "sales.catalog": "M4 5h16v14H4zM4 10h16M10 10v9",
    "chat.home": "M4 5h16v11H9l-5 4z",
    "auth.notifications": "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
    "dash.workload": "M5 20V10M12 20V4M19 20v-7",
    "sales.terms": "M7 3h10v18H7zM10 8h4M10 12h4",
    "admin.users": "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11h5M19.5 8.5v5",
    "admin.holidays": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
}


def _tz():
    try:
        return current_user.tz if current_user.is_authenticated else DEFAULT_TZ
    except Exception:
        return DEFAULT_TZ


def dt(value, with_time=True):
    if not value:
        return "–"
    loc = to_local(value, _tz())
    s = f"{loc.day} {MON[loc.month - 1]}"
    return f"{s} {loc:%H:%M}" if with_time else s


def day(value):
    if not value:
        return "–"
    return f"{value.day} {MON[value.month - 1]} {value.year}"


def rp(n):
    return "Rp " + f"{round(n or 0):,}".replace(",", ".")


def rps(n):
    n = n or 0
    if n >= 1e9:
        return f"Rp {n / 1e9:.1f} M".replace(".", ",")
    if n >= 1e6:
        return f"Rp {round(n / 1e6)} jt"
    return rp(n)


def pct(a, b):
    return f"{round(a / b * 100)}%" if b else "–"


def wa_text(e, q):
    """Pesan WhatsApp ringkas untuk penawaran yang sudah terkirim."""
    lines = [f"Yth. {e.customer.contact or e.customer.company},", "",
             f"Berikut penawaran {'penjualan' if q.tpl == 'Sale' else 'sewa'} kami ({e.enq_no} rev.{q.rev}):"]
    for l in q.lines:
        lines.append(f"- {l['qty']} x {l['item']} @ {rp(l['price'])}")
    if q.discount_pct:
        lines.append(f"Diskon {q.discount_pct:g}%")
    lines.append(f"Total {rp(q.total)}{' termasuk PPN ' + format(q.ppn_pct, 'g') + '%' if q.ppn_pct else ''}")
    if q.tpl == "Rental" and q.rental_months:
        lines.append(f"Periode sewa {q.rental_months} bulan, deposit {rp(q.deposit or 0)}")
    if q.payment_terms:
        lines.append(f"Pembayaran: {q.payment_terms}")
    if q.delivery_days:
        lines.append(f"Pengiriman: {q.delivery_days} hari kerja setelah DP")
    if q.valid_until:
        lines.append(f"Berlaku sampai {day(q.valid_until)}")
    lines += ["", "PDF lengkap kami kirim terpisah. Terima kasih."]
    return "\n".join(lines)


def register(app):
    app.jinja_env.filters.update(dt=dt, day=day, rp=rp, rps=rps, hrs=fmt_hours)
    from .services import rstate, sla
    app.jinja_env.globals.update(pct=pct, KYC=KYC, PO_CHECK=PO_CHECK, ROLES=ROLES, REGIONS=REGIONS, sla=sla, rstate=rstate, wa_text=wa_text)

    @app.context_processor
    def _nav():
        if not current_user.is_authenticated:
            return {}
        from .views.chat import unread_total
        from .models import Notification
        r = current_user.role
        bell = Notification.query.filter_by(user_id=current_user.id, read=False).count()
        chat = unread_total(current_user)
        # Menu dikelompokkan supaya mudah dicari: (judul grup, [(endpoint, label, badge)]).
        team = [("chat.home", "Chat tim", chat), ("auth.notifications", "Notifikasi", bell)]
        work = {
            "sales": [("dash.desk", "Meja saya"), ("enquiries.index", "Enquiry"), ("hub.board", "Request saya")],
            "rm": [("dash.region", "Kontrol region"), ("dash.desk", "Meja saya"), ("enquiries.index", "Enquiry"), ("hub.board", "Hand-off Hub")],
            "mgmt": [("dash.mgmt", "Semua region"), ("enquiries.index", "Enquiry"), ("hub.board", "Hand-off Hub")],
            "support": [("hub.board", "Antrean tim"), ("enquiries.index", "Enquiry terkait")],
            "admin": [("dash.mgmt", "Semua region"), ("enquiries.index", "Enquiry"), ("hub.board", "Hand-off Hub")],
        }[r]
        sell = {
            "sales": [("sales.quotes", "Penawaran"), ("sales.orders", "Order (PO)"), ("sales.catalog", "Daftar harga")],
            "rm": [("sales.quotes", "Penawaran"), ("sales.orders", "Order (PO)"), ("sales.catalog", "Daftar harga")],
            "support": [("sales.catalog", "Daftar harga")],
        }.get(r, [("sales.orders", "Order (PO)"), ("sales.catalog", "Daftar harga")])
        if r != "support":
            team.append(("dash.workload", "Beban kerja", 0))
        settings = {
            "rm": [("sales.terms", "Syarat penawaran"), ("admin.holidays", "Hari libur")],
            "admin": [("sales.terms", "Syarat penawaran"), ("admin.users", "Pengguna"), ("admin.holidays", "Hari libur")],
        }.get(r, [])
        groups = [("Kerja", [(*x, 0) for x in work]), ("Penjualan", [(*x, 0) for x in sell]), ("Tim", team)]
        if settings:
            groups.append(("Pengaturan", [(*x, 0) for x in settings]))
        # Item aktif: endpoint yang sama, kalau tidak ada (mis. detail enquiry) yang satu blueprint.
        ep = request.endpoint or ""
        items = [(g, it) for g, its in groups for it in its]
        hit = next((x for x in items if x[1][0] == ep), None) \
            or next((x for x in items if ep.split(".")[0] in ("enquiries", "hub", "sales", "chat")
                     and x[1][0].split(".")[0] == ep.split(".")[0]), None)
        return {"NAV_GROUPS": groups, "NAV_ON": hit[1][0] if hit else "", "CRUMB": (hit[0], hit[1]) if hit else None,
                "NAV_ICON": NAV_ICON, "BELL": bell, "CHAT_UNREAD": chat}
