# Tradecorp CRM

CRM penjualan Tradecorp (SBY, BPN, JKT) dalam Python Flask. Alur dan aturannya mengacu ke model HTML
dari Mas Gilang (hand-over pack 12 Nov 2026), ditambah perbaikan:

- Jam kerja SLA per zona waktu region (BPN = WITA) dan tanpa hari libur.
- Setiap perubahan KYC, tanda merah (wajib alasan), dan checklist PO tercatat di log.
- "Identitas terverifikasi" dicentang manual, tidak otomatis.
- Cek duplikat menormalkan nama perusahaan (tanpa PT/CV/Tbk) dan nomor telepon.
- Data pelanggan terpisah; "pelanggan lama" otomatis dari riwayat Won.
- Nomor ENQ dibuat server dengan counter per region per tahun (tidak bisa dobel).
- Penawaran Sale/Rental dengan PPN, diskon (di atas batas perlu RM), masa berlaku, PDF.
- Daftar harga yang bisa diubah RM, dengan riwayat perubahan.
- RM bisa mengalihkan enquiry kapan saja dengan alasan; nomor dan nilai PO.
- Chat tim internal: channel region, channel tim, thread per enquiry, pesan langsung,
  mention @kode, lampiran, pesan otomatis + tombol setujui dari sistem.
- Pengingat SLA otomatis tiap 5 menit ke chat + notifikasi (tidak dobel).

Dari mockup v0.3 (11 Nov 2026):

- Meja sales: kolom "Aksi berikutnya" dan "Jatuh tempo"; sales tidak bisa mengambil enquiry baru selama ada
  enquiry yang belum dihubungi lewat 4 jam (`CRM_BLOCK_ON_BREACH=0` untuk mematikan).
- Detail enquiry: kartu Jam SLA, daftar revisi, upload bukti kontak/follow-up (screenshot WA/email).
- Kontrol region: % bukti diunggah, update telat, kuota urgent per minggu (`CRM_URGENT_QUOTA`, default 2),
  keputusan duplikat lintas region, tombol ekspor.
- Penawaran: syarat bayar, hari pengiriman, mode per item, tombol "Salin pesan WA", item custom tanpa harga
  otomatis dikirim ke Estimator.
- Halaman Order (PO), ekspor Excel (enquiry, request, penawaran) untuk RM dan manajemen.
- Beban kerja: Hari ini / Bulan ini, filter sales, grafik enquiry per hari. Win rate 90 hari, kontak pertama 30 hari.
- Login memakai akun aplikasi sendiri (bukan akun Microsoft).

## Jalankan di laptop (development)

Cara paling gampang: klik dua kali **`jalankan.bat`**. Pertama kali ia menyiapkan semuanya sendiri
(lingkungan Python, library, `.env` dengan jam demo, data contoh), lalu membuka browser.
Syaratnya hanya Python 3.14 dan Git sudah terpasang.

Cara manual:

```bash
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env          # isi SECRET_KEY
.venv\Scripts\python -m flask --app run.py seed
.venv\Scripts\python run.py
```

Buka http://127.0.0.1:5100. Akun demo (password `demo123`, dari `seed.py`):

| Peran | Username |
|---|---|
| Sales | `adi`, `and`, `nov`, `rev`, `yul`, `end`, `evi`, `iva`, `yop`, `wel` |
| Regional Manager | `gil` (SBY), `hen` (BPN), `din` (JKT) |
| Tim support | `drafter`, `estimator`, `purchasing`, `trucking`, `depo`, `branch`, `salessupport` |
| Manajemen | `direktur` |
| Admin | `admin` |

Data contoh semuanya dummy ("(sample)"). Untuk mengisi ulang: hapus `instance/crm.db`, lalu klik `jalankan.bat` lagi.

## Dokumen penawaran (Quotation Studio), 24 Nov 2026

Penawaran dicetak di kop surat TCI baru lewat tombol **Cetak dokumen** di setiap revisi (detail enquiry,
halaman Penawaran, kontrol region). PDF polos lama diganti; link `/penawaran/<id>.pdf` diarahkan ke dokumen.

- Angka tetap milik CRM: item, harga, diskon, PPN, total, termin pembayaran, sewa/deposit. Di studio semuanya
  terkunci; ubah harga = buat revisi baru (persetujuan diskon RM tetap berlaku).
- Sales memilih layout (default: Surat penawaran – Bahasa) dan mengisi attention, subject, alamat, pembuka,
  spesifikasi; **Simpan ke CRM** menyimpan layout + teks di revisi itu dan mencatat log aktivitas.
- Layout per template: Sale 1–5, Rental 1–3. Layout BOQ (6, 7) hanya untuk Estimator (dan admin).
- Syarat & ketentuan standar diisi RM per region, template dan bahasa di menu **Syarat penawaran**; sales tidak
  bisa mengubahnya. Kosong = teks bawaan layout.
- Revisi yang menunggu RM atau ditolak tampil sebagai DRAFT dan tidak bisa dicetak.
- Penanda tangan = sales pemilik enquiry; email diisi admin di **Pengguna** (kolom baru).
- Database lama otomatis mendapat kolom baru (`quote.layout`, `quote.doc`, `user.email`) saat aplikasi start,
  setelah file database disalin ke `crm.db.backup-<tanggal>` (lihat `add_missing_columns` di `crm/__init__.py`).
  Tabel baru `quote_terms` dibuat otomatis.

File: `crm/views/sales.py` (rute `sales.document`, `sales.terms`), `crm/templates/quote_doc.html`,
`quote_terms.html`, `crm/static/quote-studio.js`, `quote-studio.css`, `letterhead-tci.png`.
Desainnya: `docs/quotation-studio-design.md`.

Diuji: 6 tes asap lulus (akses per peran, simpan layout/teks, BOQ ditolak untuk sales, syarat per region, email
pengguna, penambahan kolom database). Dicek di browser dengan data demo: dokumen terisi dari CRM, diskon dan total
sama dengan CRM, layout 1–5 muat di halaman, draft tidak bisa dicetak, simpan ke CRM + log aktivitas.
Belum diuji: hasil cetak PDF dari dalam CRM (kode cetaknya sama dengan studio mandiri yang sudah diuji),
dan upgrade database produksi yang sebenarnya.

## Navigasi, bahasa dan tema, 8 Des 2026

Desain acuan: https://claude.ai/artifact/11UCmaH2zvwNtodpByT8Jw

- Menu kiri dikelompokkan: Kerja, Penjualan, Tim, Pengaturan, dengan ikon. Chat tim, Notifikasi dan
  Hari libur sekarang ada di dalam grupnya. Halaman turunan (detail enquiry, buat penawaran) tetap
  menyorot menu induknya. Kode: `_nav()` dan `NAV_ICON` di `crm/filters.py`.
- Bar atas di semua halaman: breadcrumb, cari enquiry (Ctrl K, mencari di semua status),
  tombol ID/EN, tombol tema terang/gelap, "+ Catat enquiry".
- Tema: pilihan disimpan di browser (localStorage). Tanpa pilihan, ikut pengaturan Windows.
- Bahasa: teks di template tetap Bahasa Indonesia. Saat EN dipilih, `crm/static/i18n.js`
  menerjemahkan teks layar lewat kamus. Kalau menambah teks baru di template, tambahkan juga
  terjemahannya di kamus `D` (atau pola di `P` kalau ada angka). Nilai yang dikirim form tidak ikut
  diterjemahkan, jadi data di database tetap sama.
- Batasan: isi dari database (pesan chat, log aktivitas, pengingat SLA, nama pelanggan) dan dokumen
  penawaran tetap dalam bahasa aslinya. Teks yang belum ada di kamus tetap tampil dalam Bahasa.

Dites: `pytest` (7 lulus, termasuk tes baru menu per peran), dan di browser sebagai RM: EN/ID,
terang/gelap, daftar dan detail enquiry, lebar HP. Belum dites di browser: peran sales, manajemen,
support, admin dan halaman login (hanya lewat tes otomatis).

## Produksi (PC Surabaya)

Sebelum memasang versi ini: salin dulu folder `instance/` (backup), lalu restart service. Kolom baru ditambahkan
otomatis saat start (dengan salinan database sendiri). Setelah itu isi email setiap sales di **Pengguna** dan
syarat standar tiap region di **Syarat penawaran**.


`python serve.py` (waitress, port 8000), dijadikan Windows Service dengan NSSM, akses luar lewat
Tailscale Funnel akun Mas Gilang. Ganti semua password demo, isi `SECRET_KEY` baru di `.env`.

## Tes

```bash
.venv\Scripts\python -m pip install pytest
.venv\Scripts\python -m pytest -q tests
```

## Belum ada

Push notifikasi ke HP, intake email otomatis (butuh izin admin M365), migrasi database (Alembic),
backup terjadwal.

## Isi lain di repo

- `CLAUDE.md`: memori proyek untuk Claude Code (keputusan, aturan kerja, peta kode).
- `model/`: model HTML asli Mas Gilang dan `seed.json` (sumber `seed_data.json`). Bisa dijalankan sendiri dengan
  `node server.js` (http://localhost:8080); cara pakai dan catatan perubahannya ada di `model/README.md`.
- `docs/`: IT hand-over, mockup v0.3, tautan PRD.
- `tools/gen_seed.py`: pembuat ulang data contoh.
