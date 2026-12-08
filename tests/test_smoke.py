"""Tes asap: semua peran login, buka semua halaman, dan jalankan alur utama."""

import io
import os
import re
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest

from crm import create_app, db
from crm.models import Enquiry, Message, Notification, Quote, Request


@pytest.fixture()
def app():
    tmp = tempfile.mkdtemp()
    app = create_app({"TESTING": True, "WTF_CSRF_ENABLED": False,
                      "SQLALCHEMY_DATABASE_URI": "sqlite:///" + os.path.join(tmp, "t.db"),
                      "UPLOAD_DIR": tmp, "DEMO_NOW": "2026-11-12T10:00:00+07:00"})
    with app.test_request_context():
        from seed import run
        run("demo12345")
    yield app
    with app.app_context():
        db.session.remove()
        db.engine.dispose()


def login(c, u):
    c.post("/logout")
    r = c.post("/login", data={"username": u, "password": "demo12345"})
    assert r.status_code == 302, u


PAGES = {
    "adi": ["/meja", "/enquiry/", "/enquiry/?status=all", "/hub/", "/penawaran", "/beban-kerja", "/beban-kerja?p=today",
            "/daftar-harga", "/chat/", "/notifikasi", "/enquiry/baru", "/order"],
    "gil": ["/region", "/meja", "/enquiry/", "/hub/", "/penawaran", "/beban-kerja", "/beban-kerja?p=today&s=ADI",
            "/daftar-harga", "/chat/", "/admin/hari-libur", "/order", "/ekspor.xlsx", "/syarat-penawaran"],
    "direktur": ["/manajemen", "/enquiry/", "/hub/", "/beban-kerja", "/daftar-harga", "/chat/", "/enquiry/?region=BPN",
                 "/order", "/ekspor.xlsx"],
    "drafter": ["/hub/", "/enquiry/", "/daftar-harga", "/chat/"],
    "admin": ["/manajemen", "/admin/pengguna", "/admin/hari-libur", "/region", "/chat/", "/syarat-penawaran?region=BPN"],
}


def test_all_pages(app):
    c = app.test_client()
    for user, pages in PAGES.items():
        login(c, user)
        for p in pages:
            r = c.get(p, follow_redirects=True)
            assert r.status_code == 200, (user, p, r.status_code)
        with app.app_context():
            ids = [e.id for e in Enquiry.query.all()]
        for eid in ids:
            r = c.get(f"/enquiry/{eid}")
            assert r.status_code in (200, 403), (user, eid)
        r = c.get("/")
        assert r.status_code == 302


def test_nav_groups(app):
    c = app.test_client()
    login(c, "gil")
    html = c.get("/region").get_data(as_text=True)
    for s in ('aria-label="Pengaturan"', "Hari libur", 'data-lang="en"', "data-theme-toggle", 'id="gsearch"'):
        assert s in html, s
    with app.app_context():
        eid = Enquiry.query.filter_by(region="SBY").first().id
    html = c.get(f"/enquiry/{eid}").get_data(as_text=True)
    assert '<a href="/enquiry/" class="on"' in html  # detail menandai menu Enquiry + breadcrumb
    login(c, "drafter")
    html = c.get("/hub/").get_data(as_text=True)
    assert 'aria-label="Pengaturan"' not in html and "Antrean tim" in html


def test_scope(app):
    c = app.test_client()
    login(c, "adi")
    with app.app_context():
        other = Enquiry.query.filter(Enquiry.seller_code != "ADI").first().id
        bpn = Enquiry.query.filter_by(region="BPN").first().id
    assert c.get(f"/enquiry/{other}").status_code == 403
    assert c.get("/manajemen").status_code == 403
    login(c, "gil")
    assert c.get(f"/enquiry/{bpn}").status_code == 403


def test_flow(app):
    c = app.test_client()
    login(c, "adi")
    new = {"source": "WhatsApp", "seller": "ADI", "company": "PT Uji Coba", "contact": "Bu Rina",
           "phone": "0812 9999 1234", "product": "20ft office", "qty": "2", "location": "Sidoarjo",
           "line": "Container", "type": "Retail"}
    # aturan blokir: ADI punya enquiry yang belum dihubungi lewat 4 jam
    r = c.post("/enquiry/baru", data=new, follow_redirects=True)
    assert "Belum bisa ambil enquiry baru".encode() in r.data
    with app.app_context():
        blocked = Enquiry.query.filter_by(enq_no="ENQ-SBY-ADI-261111-0014").first().id
    c.post(f"/enquiry/{blocked}/kontak", data={"how": "WhatsApp", "note": "sudah", "file": (io.BytesIO(b"png"), "bukti.png")},
           content_type="multipart/form-data")
    with app.app_context():
        from crm.models import Activity
        a = Activity.query.filter_by(enquiry_id=blocked, kind="contact").first()
        assert a.has_proof and a.file_path
        aid = a.id
    assert c.get(f"/enquiry/aktivitas/{aid}/file").status_code == 200
    # buat enquiry baru
    r = c.post("/enquiry/baru", data=new)
    assert r.status_code == 302
    with app.app_context():
        e = Enquiry.query.filter(Enquiry.enq_no.like("ENQ-SBY-ADI-%")).order_by(Enquiry.id.desc()).first()
        assert e.customer.company == "PT Uji Coba" and not e.kyc["identity"]
        eid = e.id
        assert re.match(r"ENQ-SBY-ADI-\d{6}-0017$", e.enq_no), e.enq_no   # data contoh SBY sampai 0016
    # duplikat: nama tanpa PT dan beda format telepon
    r = c.post("/enquiry/baru", data={"source": "Direct email", "seller": "ADI", "company": "Uji Coba, PT", "product": "lagi"})
    assert b"sudah punya enquiry" in r.data
    # gerbang identitas
    r = c.post(f"/enquiry/{eid}/request", data={"dept": "Drafter", "title": "layout", "catalog": "on"}, follow_redirects=True)
    assert "Gerbang identitas".encode() in r.data
    # KYC + log
    c.post(f"/enquiry/{eid}/kyc", data={"identity": "on", "need": "on", "layout": "on", "qty": "on", "timeline": "on", "location": "on"})
    with app.app_context():
        e = db.session.get(Enquiry, eid)
        assert e.score == 75 and e.tier == "A"
    r = c.get(f"/enquiry/{eid}")
    assert "KYC diubah".encode() in r.data
    # kontak, request urgent
    c.post(f"/enquiry/{eid}/kontak", data={"how": "WhatsApp", "note": "sudah telepon"})
    c.post(f"/enquiry/{eid}/request", data={"dept": "Drafter", "title": "layout 2 unit", "catalog": "on", "urgent": "on"})
    with app.app_context():
        rq = Request.query.filter_by(enquiry_id=eid).first()
        assert rq.status == "pending"
        rid = rq.id
    # chat dengan mention
    with app.app_context():
        from crm.models import Channel
        ch = Channel.query.filter_by(key=f"enq:{eid}").first().id
    c.post(f"/chat/{ch}/kirim", data={"text": "Tolong cek @GIL"})
    # penawaran dengan diskon besar -> menunggu RM
    with app.app_context():
        from crm.models import CatalogItem
        cat = CatalogItem.query.filter_by(mode="Sale").first().id
    c.post(f"/enquiry/{eid}/penawaran", data={"tpl": "Sale", "save": "1", "cat0": cat, "qty0": "2", "discount": "10", "ppn": "11"})
    with app.app_context():
        q = Quote.query.filter_by(enquiry_id=eid).first()
        assert q.status == "waiting"
        qid = q.id
    r = c.get(f"/penawaran/{qid}.pdf")       # link lama diarahkan ke dokumen studio
    assert r.status_code == 302 and r.headers["Location"].endswith(f"/penawaran/{qid}/dokumen")
    r = c.get(f"/penawaran/{qid}/dokumen")
    assert r.status_code == 200 and b'"status": "waiting"' in r.data
    # RM menyetujui
    login(c, "gil")
    assert c.post(f"/hub/{rid}/setujui").status_code == 302
    assert c.post(f"/penawaran/{qid}/setujui").status_code == 302
    r = c.get("/notifikasi")
    assert "menyebut Anda".encode() in r.data
    # drafter menerima & mengembalikan
    login(c, "drafter")
    assert c.post(f"/hub/{rid}/terima").status_code == 302
    assert c.post(f"/hub/{rid}/kembalikan", data={"note": "gambar terlampir"}).status_code == 302
    with app.app_context():
        assert db.session.get(Request, rid).status == "returned"
        assert db.session.get(Enquiry, eid).stage == "Quote sent"
    # status lost wajib alasan
    login(c, "adi")
    r = c.post(f"/enquiry/{eid}/status", data={"status": "Lost", "note": "x"}, follow_redirects=True)
    assert "alasan kalah".encode() in r.data
    # kuota urgent: data contoh 1 + tes 1 = 2 (batas), yang ketiga ditolak
    r = c.post(f"/enquiry/{eid}/request", data={"dept": "Estimator", "title": "harga", "urgent": "on"}, follow_redirects=True)
    assert "Kuota request urgent".encode() in r.data
    # item custom tanpa harga -> request ke Estimator
    c.post(f"/enquiry/{eid}/penawaran", data={"tpl": "Sale", "save": "1", "custom0": "Pintu kaca custom", "qty0": "1"})
    with app.app_context():
        assert Request.query.filter(Request.enquiry_id == eid, Request.title.like("Harga item custom%")).count() == 1
    # SLA job jalan
    with app.test_request_context():
        from crm.sla_job import run_check
        assert run_check() > 0
        assert run_check() == 0   # tidak dobel
        assert Message.query.count() > 0


def test_cross_region_duplicate(app):
    c = app.test_client()
    login(c, "nov")
    base = {"source": "Direct email", "seller": "NOV", "company": "Bumi Konstruksi (sample)", "product": "Mess 40ft"}
    r = c.post("/enquiry/baru", data=base)
    assert "region SBY".encode() in r.data
    with app.app_context():
        other = Enquiry.query.filter_by(enq_no="ENQ-SBY-ADI-261111-0014").first()
        cid, oid = other.customer_id, other.id
    r = c.post("/enquiry/baru", data=dict(base, decision="linked", customer_id=cid, linked_to=oid))
    assert r.status_code == 302
    with app.app_context():
        e = Enquiry.query.filter_by(region="BPN", dup_review=oid).first()
        assert e is not None
        eid = e.id
    login(c, "hen")
    assert "Keputusan duplikat".encode() in c.get("/region").data
    c.post(f"/enquiry/{eid}/duplikat", data={"choice": "handover"})
    with app.app_context():
        e = db.session.get(Enquiry, eid)
        assert e.dup_review is None and e.status == "Not prospectable"


def _sent_quote(app, c):
    """Penawaran Sale terkirim (tanpa diskon) di enquiry milik ADI. Kembalikan (eid, qid)."""
    with app.app_context():
        from crm.models import CatalogItem
        e = Enquiry.query.filter_by(seller_code="ADI").filter(Enquiry.status.in_(("Ongoing", "New"))).first()
        cat = CatalogItem.query.filter_by(mode="Sale").first().id
        eid = e.id
    login(c, "adi")
    c.post(f"/enquiry/{eid}/penawaran", data={"tpl": "Sale", "save": "1", "cat0": cat, "qty0": "3", "discount": "0", "ppn": "11"})
    with app.app_context():
        q = Quote.query.filter_by(enquiry_id=eid).order_by(Quote.id.desc()).first()
        assert q.status == "sent"
        return eid, q.id


def test_quote_document(app):
    import json
    from crm.models import Activity, QuoteTerms
    c = app.test_client()
    eid, qid = _sent_quote(app, c)
    url = f"/penawaran/{qid}/dokumen"
    r = c.get(url)
    assert r.status_code == 200
    data = json.loads(re.search(rb'id="crm-quote">(.*?)</script>', r.data, re.S).group(1))
    with app.app_context():
        q = db.session.get(Quote, qid)
        e = db.session.get(Enquiry, eid)
        assert data["state"]["ref"] == f"{e.enq_no}-rev{q.rev}"            # D6
        assert data["state"]["model"] == "3"                                # D2
        assert data["crm"]["total"] == q.total and data["crm"]["layouts"] == ["1", "2", "3", "4", "5"]
        assert sum(i["qty"] * i["price"] for i in data["state"]["items"]) == q.subtotal
    # sales menyimpan layout + teks; BOQ ditolak (D1)
    r = c.post(url, json={"layout": "2", "doc": {"attn": "Bu Rina", "intro": "Halo", "evil": "x"}})
    assert r.status_code == 200 and r.get_json()["ok"]
    assert c.post(url, json={"layout": "6", "doc": {}}).status_code == 400
    with app.app_context():
        q = db.session.get(Quote, qid)
        assert q.layout == "2" and q.doc == {"attn": "Bu Rina", "intro": "Halo"}
        assert Activity.query.filter(Activity.enquiry_id == eid, Activity.text.like("Dokumen penawaran%")).count() == 1
    # syarat standar: hanya RM region sendiri (D5)
    assert c.post("/syarat-penawaran", data={"Sale_id": "Harga franco Surabaya."}).status_code == 403
    login(c, "gil")
    c.post("/syarat-penawaran", data={"Sale_id": "Harga franco Surabaya.", "Sale_en": "Price franco Surabaya."})
    login(c, "hen")
    c.post("/syarat-penawaran", data={"Sale_id": "Ubah dari BPN"})
    with app.app_context():
        assert QuoteTerms.query.filter_by(region="SBY", tpl="Sale", lang="id").one().terms == "Harga franco Surabaya."
        assert QuoteTerms.query.filter_by(region="BPN", tpl="Sale", lang="id").one().terms == "Ubah dari BPN"
    login(c, "adi")
    data = json.loads(re.search(rb'id="crm-quote">(.*?)</script>', c.get(url).data, re.S).group(1))
    assert data["crm"]["terms"] == {"id": "Harga franco Surabaya.", "en": "Price franco Surabaya."}
    assert data["crm"]["intro"] == "Halo" and data["state"]["model"] == "2"
    # akses: seller lain 403, manajemen boleh lihat tapi tidak menyimpan
    login(c, "and")
    assert c.get(url).status_code == 403
    login(c, "direktur")
    assert c.get(url).status_code == 200
    assert c.post(url, json={"layout": "3", "doc": {}}).status_code == 403
    # Estimator dengan request di enquiry ini boleh layout BOQ; bagian BOQ tetap ada saat sales menyimpan lagi
    with app.app_context():
        from crm.services import now
        db.session.add(Request(enquiry_id=eid, dept="Estimator", seller_code="ADI", region="SBY", title="BOQ", sent_at=now()))
        db.session.commit()
    login(c, "estimator")
    assert c.post(url, json={"layout": "6", "doc": {"sections": ["MAIN OFFICE"]}}).status_code == 200
    login(c, "adi")
    assert c.post(url, json={"layout": "3", "doc": {"attn": "Bu Rina"}}).status_code == 200
    with app.app_context():
        assert db.session.get(Quote, qid).doc["sections"] == ["MAIN OFFICE"]
    # email pengguna untuk tanda tangan (D4)
    login(c, "admin")
    with app.app_context():
        from crm.models import User
        uid = User.query.filter_by(username="adi").one().id
    c.post("/admin/pengguna", data={"id": uid, "active": "on", "email": "adi@example.com"})
    login(c, "adi")
    data = json.loads(re.search(rb'id="crm-quote">(.*?)</script>', c.get(url).data, re.S).group(1))
    assert data["state"]["sEmail"] == "adi@example.com"


def test_add_missing_columns(app):
    from sqlalchemy import inspect, text
    from crm import add_missing_columns
    with app.app_context():
        with db.engine.begin() as conn:
            conn.execute(text('ALTER TABLE "user" DROP COLUMN email'))
        add_missing_columns(app)
        assert "email" in {c["name"] for c in inspect(db.engine).get_columns("user")}
        path = app.config["SQLALCHEMY_DATABASE_URI"][10:]
        assert any(f.startswith(os.path.basename(path) + ".backup-") for f in os.listdir(os.path.dirname(path)))
