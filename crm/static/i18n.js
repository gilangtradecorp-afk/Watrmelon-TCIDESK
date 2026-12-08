// Tombol ID/EN dan tema. Teks antarmuka ditulis dalam Bahasa; saat EN dipilih, teks layar
// diterjemahkan lewat kamus di bawah (cocok utuh per potongan teks, plus beberapa pola angka).
// shortcut: data dari database (pesan chat, log, pengingat SLA) tetap Bahasa; kalau butuh terjemahan penuh, pindah ke Flask-Babel.
(function () {
  var D = {
    // menu, bar atas
    "Kerja": "Work", "Penjualan": "Sales", "Tim": "Team", "Pengaturan": "Settings",
    "Meja saya": "My desk", "Kontrol region": "Region control", "Semua region": "All regions",
    "Request saya": "My requests", "Antrean tim": "Team queue", "Enquiry terkait": "Related enquiries",
    "Penawaran": "Quotations", "Daftar harga": "Price list", "Chat tim": "Team chat", "Notifikasi": "Notifications",
    "Beban kerja": "Workload", "Syarat penawaran": "Quotation terms", "Pengguna": "Users", "Hari libur": "Holidays",
    "Ganti password": "Change password", "Keluar": "Sign out", "Catat enquiry": "Log enquiry",
    "Cari nomor ENQ, pelanggan, produk": "Search ENQ number, customer, product", "Bahasa": "Language",
    "Ganti tema terang/gelap": "Toggle light/dark theme", "Tim support": "Support team",
    // umum
    "Cari": "Search", "Cari nomor, pelanggan, produk": "Search number, customer, product", "ditampilkan": "shown",
    "Terbuka": "Open", "Semua": "All", "Simpan": "Save", "Batal": "Cancel", "Hapus": "Delete", "Kirim": "Send",
    "Kembali": "Back", "Buka": "Open", "Tambah": "Add", "Setujui": "Approve", "Tolak": "Reject", "Terima": "Accept",
    "Masuk": "Sign in", "Masuk dengan akun yang diberikan admin": "Sign in with the account your admin gave you",
    "Nomor": "Number", "Pelanggan": "Customer", "Produk": "Product", "Tahap": "Stage", "Pemilik": "Owner",
    "Tanggal": "Date", "Jumlah": "Qty", "Harga": "Price", "Nilai": "Value", "Kode": "Code", "Nama": "Name",
    "Peran": "Role", "Aktif": "Active", "Lokasi": "Location", "Kontak": "Contact", "Sumber": "Source",
    "Kebutuhan": "Need", "Kategori": "Category", "Satuan": "Unit", "Periode": "Period", "Revisi": "Revision",
    "Dokumen": "Document", "Lampiran": "Attachment", "Pesan": "Message", "Dari": "From", "Orang": "People",
    "Skor": "Score", "Skor KYC": "KYC score", "Alasan": "Reason", "Berlaku": "Valid", "Baru": "New",
    "Selesai": "Done", "Berjalan": "In progress", "Telat": "Late", "Lewat": "Via", "Diam": "Silent",
    "Hari ini": "Today", "Besok": "Tomorrow", "Bulan ini": "This month", "bulan ini": "this month", "hari ini": "today",
    "Hanya baca": "Read only", "Tidak ada": "None", "Tidak ada data": "No data", "Sistem": "System",
    "Telepon": "Phone", "Kunjungan": "Visit", "Telepon / WA": "Phone / WA", "Telepon / email": "Phone / email",
    "Perusahaan": "Company", "Nama kontak": "Contact name", "Sewa": "Rental", "Terkirim": "Sent",
    "Dikirim": "Sent", "Diterima": "Accepted", "Ditolak": "Rejected", "Dikerjakan": "In progress",
    "oleh": "by", "dari": "of", "total": "total", "region": "region", "pemilik": "owner", "diskon": "discount",
    "urgent": "urgent", "revisi": "revisions", "rev": "rev", "per unit": "per unit", "jam kerja": "business hours",
    "slot/hari": "slots/day", "terpakai": "used", "Rata-rata respons 1": "Avg first response",
    // dasbor
    "Tugas hari ini": "Today's tasks", "Aksi berikutnya": "Next action", "Jatuh tempo": "Due",
    "yang telat dulu, lalu tier dan jatuh tempo · klik baris untuk membuka": "overdue first, then tier and due date · click a row to open",
    "Request saya ke tim": "My requests to teams", "Enquiry baru hari ini": "New enquiries today",
    "Enquiry terbuka": "Open enquiries", "Update status telat": "Late status updates", "Follow-up penawaran": "Quotation follow-up",
    "Kontak pertama (30 hari)": "First contact (30 days)", "Win rate (90 hari)": "Win rate (90 days)",
    "aturan 3 hari kerja": "3 business day rule", "komentar harian": "daily comment", "target 4 jam": "target 4 h",
    "Tidak ada yang terbuka. Catat enquiry untuk mulai": "Nothing open. Log an enquiry to start",
    "SLA terlewat": "SLA breached", "Kontak pertama maksimal 4 jam kerja": "First contact within 4 business hours",
    "Anda belum bisa ambil enquiry baru sampai ini dihubungi": "You can't take new enquiries until this one is contacted",
    "Enquiry bulan ini": "Enquiries this month", "Enquiry hari ini": "Enquiries today", "Enquiry per hari": "Enquiries per day",
    "Enq. bulan ini": "Enq. this month", "Pelanggaran SLA terbuka": "Open SLA breaches", "Pelanggaran terbuka": "Open breaches",
    "Penawaran beredar": "Quotations out", "PO menang": "POs won", "Porsi Tier A": "Tier A share", "Tier A terbuka": "Open Tier A",
    "Request telat": "Late requests", "Pipeline per tier": "Pipeline by tier", "Per tahap": "By stage",
    "Perbandingan region": "Region comparison", "Penjualan perusahaan · semua region": "Company sales · all regions",
    "Penjualan perusahaan – semua region": "Company sales – all regions", "Bulan berjalan": "Month to date",
    "Ekspor Excel": "Export Excel", "Ekspor data (Excel": "Export data (Excel", "Ekspor untuk rapat manajemen": "Export for management meeting",
    "Hanya baca. Mengalihkan, menyetujui, dan mengubah tetap di RM": "Read only. Reassigning, approving and editing stay with the RM",
    "Perlu dialihkan": "Needs reassigning", "belum dihubungi lebih dari 8 jam kerja": "not contacted for more than 8 business hours",
    "Tidak ada. Semua enquiry baru dihubungi tepat waktu": "None. All new enquiries were contacted on time",
    "Pelanggaran sales / RM": "Sales / RM breaches", "Tidak ada pelanggaran": "No breaches", "Disiplin tim": "Team discipline",
    "Responsivitas tim": "Team responsiveness", "bagaimana tiap tim membalas sales": "how each team responds to sales",
    "Beban kerja & interaksi tim": "Workload & team interaction", "Beban enquiry per sales": "Enquiry load per sales",
    "Beban": "Load", "Request sales per tim": "Sales requests per team", "Kontak 1 (30 hr": "1st contact (30 d",
    "Win rate (90 hr": "Win rate (90 d", "Alasan kalah (90 hari": "Loss reasons (90 days", "Update telat": "Late updates",
    "Aman": "Safe", "Pantau": "Watch", "Tindak": "Act", "Sedang": "Medium", "Tinggi": "High",
    "angka merah = belum ditanggapi": "red number = no response yet", "aturan sama untuk semua region": "same rule for all regions",
    "diam terlama di atas": "longest silent first", "Diam terlama": "Longest silent", "lewat target tim": "past team target",
    "kontak, update, atau follow-up": "contact, update or follow-up", "tanpa terima, tolak, atau komentar": "without accept, reject or comment",
    "paket tidak jelas / kurang": "package unclear / incomplete", "jam Drafter yang dihemat": "Drafter hours saved",
    "enquiry Lost, alasan wajib diisi": "Lost enquiries, reason required", "enquiry terbuka, nilai penawaran terakhir": "open enquiries, latest quotation value",
    "Cuti, resign, beban kerja, belum dihubungi 8 jam": "Leave, resignation, workload, not contacted in 8 hours",
    "Urgent minggu ini": "Urgent this week", "kuota urgent minggu ini": "urgent quota this week", "Menunggu persetujuan": "Awaiting approval",
    "Tidak ada yang perlu disetujui": "Nothing to approve", "Semua sales": "All sales", "sales dan RM": "sales and RM",
    "Sales · tim": "Sales · team", "Sales – tim": "Sales – team", "Tidak ada yang aktif": "Nothing active",
    // enquiry
    "Enquiry": "Enquiries", "Tidak ada enquiry yang cocok": "No matching enquiries", "Daftar enquiry": "Enquiry list",
    "Buat enquiry": "Create enquiry", "Sumber enquiry": "Enquiry source", "Lini bisnis": "Business line", "Retail / proyek": "Retail / project",
    "Produk yang dibutuhkan": "Product needed", "Perusahaan *": "Company *", "Produk yang dibutuhkan *": "Product needed *",
    "Kebutuhan: produk, ukuran, jumlah, lokasi, syarat khusus *": "Need: product, size, qty, location, special terms *",
    "Dibutuhkan": "Needed", "Dibutuhkan kapan": "Needed by", "Harga dibutuhkan": "Price needed", "Harga dibutuhkan kapan": "Price needed by",
    "Pemilik (sales": "Owner (sales", "cek duplikat, 60 hari": "duplicate check, 60 days",
    "Email langsung dan WhatsApp wajib dicatat. Pencatatan masuk hitungan KPI": "Direct email and WhatsApp must be logged. Logging counts toward KPIs",
    "Tandai sudah dihubungi": "Mark as contacted", "Update status": "Update status", "Catat follow-up": "Log follow-up",
    "Apa yang dibicarakan *": "What was discussed *", "Apa yang terjadi, apa yang berubah *": "What happened, what changed *",
    "Komentar: apa yang ditunggu, apa yang berubah *": "Comment: what are we waiting for, what changed *",
    "Bukti: screenshot WA / email": "Proof: WA / email screenshot", "atau keterangan bukti": "or proof description",
    "atau keterangan bukti (judul email, jam telepon": "or proof description (email subject, call time",
    "Bukti diunggah": "Proof uploaded", "Alasan kalah": "Loss reason", "Alasan kalah (wajib kalau Lost": "Loss reason (required if Lost",
    "Alasan tidak prospek": "Not-prospect reason", "Alasan tidak prospek (wajib kalau Not prospectable": "Not-prospect reason (required if Not prospectable",
    "Tanda merah": "Red flag", "Alasan tanda merah": "Red flag reason", "Hapus tanda merah": "Remove red flag",
    "Simpan KYC": "Save KYC", "Jam SLA": "SLA clock", "Log aktivitas": "Activity log", "Belum ada aktivitas": "No activity yet",
    "Diskusi enquiry": "Enquiry discussion", "Belum ada diskusi": "No discussion yet", "Thread enquiry": "Enquiry thread",
    "Request ke tim": "Request to team", "Kirim request ke tim": "Send request to team", "Kirim request": "Send request",
    "Request urgent": "Urgent request", "Lead time minimum: Drafter 3 hari, Estimator 2 hari. Request yang tidak lengkap dikembalikan": "Minimum lead time: Drafter 3 days, Estimator 2 days. Incomplete requests are returned",
    "Sudah cek katalog, tidak ada desain standar yang cocok": "Catalog checked, no standard design fits",
    "Hanya cek harga (rentang harga katalog, tanpa Drafter/Estimator": "Price check only (catalog price range, no Drafter/Estimator",
    "Identitas belum dianggap terverifikasi walau datanya lengkap. Centang manual di KYC setelah dicek": "Identity is not verified even if the data is complete. Tick it in KYC after checking",
    "Tier A 70+, B 40–69, C di bawah 40. Identitas wajib sebelum request ke Drafter atau Estimator": "Tier A 70+, B 40–69, C below 40. Identity required before requests to Drafter or Estimator",
    "Alihkan": "Reassign", "Alihkan ke": "Reassign to", "Alihkan ke sales lain": "Reassign to another seller",
    "Tutup sebagai Lost": "Close as Lost", "tutup sebagai Lost, bisa dibuka lagi": "close as Lost, can be reopened",
    "Tidak ada respons 7 hari": "No response for 7 days", "Buka lagi (pelanggan kembali": "Reopen (customer returned",
    "Pindah ke": "Move to", "Checklist serah-terima PO": "PO handover checklist", "Paket serah-terima PO": "PO handover package",
    "Simpan checklist": "Save checklist", "Kirim paket ke RM untuk disetujui": "Send package to RM for approval",
    "Menunggu persetujuan RM": "Awaiting RM approval", "Menunggu keputusan RM": "Awaiting RM decision",
    "Setujui, buka work order": "Approve, open work order", "Nomor PO": "PO number", "Nilai PO": "PO value", "Nilai PO (Rp": "PO value (Rp",
    "Riwayat perubahan harga": "Price change history", "Belum ada perubahan": "No changes yet",
    "Belum ada revisi gambar, harga, atau penawaran": "No drawing, price or quotation revisions yet",
    "Pelanggan ini sudah punya enquiry": "This customer already has an enquiry", "Keputusan duplikat": "Duplicate decision",
    "Duplikat lintas region": "Cross-region duplicate", "Pelanggan sama": "Same customer", "Tetap di": "Stay in",
    "Serahkan ke": "Hand over to", "Serahkan ke region lain": "Hand over to another region",
    "Catat sebagai kiriman ulang di sini": "Log as a repeat submission here", "Kebutuhan baru: buat enquiry terhubung": "New need: create linked enquiry",
    "Kalau ini kebutuhan baru dari pelanggan yang sama": "If this is a new need from the same customer",
    "Tidak ada enquiry lain dari pelanggan ini": "No other enquiries from this customer",
    "terhubung ke enquiry sebelumnya": "linked to previous enquiry", "semua di bawah satu nomor ENQ": "all under one ENQ number",
    "pelanggan ini dipegang region": "this customer is handled by region", "pelanggan ini juga dipegang": "this customer is also handled by",
    "pelanggan juga dipegang region lain": "customer is also handled by another region",
    "jadi RM Anda akan diminta memutuskan siapa yang menangani": "so your RM will be asked to decide who handles it",
    "Ditemukan lewat email, telepon, atau nama perusahaan (tanpa PT/CV) dalam jendela 60 hari. Kiriman ulang bukan enquiry baru": "Found by email, phone or company name (without PT/CV) within 60 days. A repeat submission is not a new enquiry",
    "Belum bisa ambil enquiry baru": "Can't take new enquiries yet", "pemilik awal": "original owner", "enquiry baru dari": "new enquiries from",
    "belum dihubungi lewat 4 jam kerja. Hubungi dulu, atau minta RM mencatatkan enquiry baru ini": "not contacted within 4 business hours. Contact it first, or ask your RM to log this new enquiry",
    "Buat penawaran": "Create quotation", "Lihat dokumen": "View document", "Salin pesan WA": "Copy WA message", "Tersalin": "Copied",
    "Follow-up berikutnya": "Next follow-up", "Update 3 hari berikutnya": "Next 3-day update", "Hubungi lagi atau tutup": "Contact again or close",
    "Follow-up harian + bukti": "Daily follow-up + proof", "Kontak pertama": "First contact", "Lengkapi checklist PO": "Complete PO checklist",
    "Tunggu persetujuan RM": "Wait for RM approval", "Follow-up harian belum dicatat": "Daily follow-up not logged",
    "Follow-up tercatat": "Follow-up logged", "Urgent: menunggu RM": "Urgent: waiting for RM", "Menunggu diterima": "Waiting to be accepted",
    "Sudah dikembalikan": "Returned", "Telat dari target": "Past target", "Dialihkan ke katalog": "Redirected to catalog",
    "Identitas terverifikasi (orang + perusahaan)": "Identity verified (person + company)", "Pelanggan lama": "Returning customer",
    "Kebutuhan jelas, tahu apa yang dibeli": "Clear need, knows what to buy", "Ada layout atau gambar": "Has layout or drawing",
    "Jumlah diketahui": "Quantity known", "Timeline diketahui": "Timeline known", "Lokasi diketahui": "Location known",
    "Budget atau pengambil keputusan diketahui": "Budget or decision maker known",
    "Gambar disetujui pelanggan (tanda tangan, email, atau lisan: siapa dan kapan": "Drawing approved by customer (signature, email or verbal: who and when",
    "Penawaran final dengan nomor revisi": "Final quotation with revision number", "PO cocok dengan penawaran: item, jumlah, harga": "PO matches quotation: items, qty, price",
    "Syarat PO jelas: denda telat, garansi, pengiriman": "PO terms clear: late penalty, warranty, delivery",
    "Timeline produksi dan tanggal kirim": "Production timeline and delivery date", "Syarat bayar: DP, progres, saat BAST": "Payment terms: DP, progress, at BAST",
    "Bukan target pasar": "Not target market", "Data palsu / spam": "Fake data / spam", "Hanya tanya-tanya": "Just asking",
    "Lokasi tidak terjangkau": "Location out of reach", "Lainnya": "Other", "Permintaan tidak jelas": "Unclear request",
    "Informasi kurang": "Missing information", "Timeline tidak realistis": "Unrealistic timeline", "Di luar cakupan": "Out of scope",
    // hub
    "Satu antrean bersama, diurutkan skor KYC dan ditandai region": "One shared queue, sorted by KYC score and marked by region",
    "Lebih dari 4 jam kerja: pengingat ke tim. Lebih dari 1 hari kerja: ditandai ke RM": "Over 4 business hours: reminder to team. Over 1 business day: flagged to RM",
    "Belum ditanggapi": "No response yet", "Semua request sudah ditanggapi": "All requests have a response", "Belum ada request": "No requests yet",
    "Colek": "Nudge", "Colekan": "Nudges", "Kembalikan": "Return", "Kembalikan ke sales": "Return to sales", "Ke katalog": "To catalog",
    "Tolak request": "Reject request", "Yang dikembalikan (gambar, harga, jadwal, jawaban) *": "What is returned (drawing, price, schedule, answer) *",
    "Yang harus diperbaiki sales *": "What sales must fix *", "Setujui urgent": "Approve urgent", "Menunggu RM": "Waiting for RM",
    "Ditolak RM": "Rejected by RM", "Urgent tidak disetujui": "Urgent not approved",
    "Urgent (besok). Perlu persetujuan RM · kuota minggu ini": "Urgent (tomorrow). Needs RM approval · quota this week",
    "Urgent (besok). Perlu persetujuan RM – kuota minggu ini": "Urgent (tomorrow). Needs RM approval – quota this week",
    // penawaran, order, harga
    "Belum ada penawaran": "No quotations yet", "Penawaran terakhir per enquiry": "Latest quotation per enquiry", "Penawaran rev": "Quotation rev",
    "Nilai penawaran": "Quotation value", "Dokumen penawaran": "Quotation document", "Diskon penawaran": "Quotation discount",
    "Dua template, Sale dan Rental. Harga dari daftar harga bersama, PPN dan diskon dihitung otomatis": "Two templates, Sale and Rental. Prices from the shared price list; VAT and discount calculated automatically",
    "Item dari daftar harga": "Items from price list", "atau item custom": "or custom item", "Tambah item": "Add item",
    "Harga custom (Rp) · kosongkan untuk minta ke Estimator": "Custom price (Rp) · leave empty to ask Estimator",
    "Harga custom (Rp) – kosongkan untuk minta ke Estimator": "Custom price (Rp) – leave empty to ask Estimator",
    "Diskon (%) · di atas": "Discount (%) · above", "Diskon (%) – di atas": "Discount (%) – above", "perlu persetujuan RM": "needs RM approval",
    "Pengiriman (hari kerja setelah DP": "Delivery (business days after DP", "Syarat pembayaran": "Payment terms",
    "Periode sewa (bulan": "Rental period (months", "Deposit (Rp": "Deposit (Rp", "PPN (%": "VAT (%",
    "Simpan dan tandai terkirim": "Save and mark as sent", "Simpan ke CRM": "Save to CRM", "Lihat draft": "View draft", "Cetak dokumen": "Print document",
    "Belum ada order": "No orders yet", "Enquiry yang menang, dari PO diterima sampai diserahkan ke Finance": "Won enquiries, from PO received to handover to Finance",
    "Nama item": "Item name", "Harga (Rp": "Price (Rp", "Hanya RM yang bisa mengubah harga": "Only RMs can change prices",
    "RM dan admin bisa mengubah harga. Setiap perubahan tercatat": "RMs and admins can change prices. Every change is logged",
    "Terakhir diubah": "Last changed", "Syarat & ketentuan standar yang dicetak di dokumen penawaran region ini. Sales tidak bisa mengubahnya. Satu baris = satu poin. Kosongkan untuk memakai teks bawaan layout": "Standard terms & conditions printed on this region's quotations. Sales can't change them. One line = one point. Leave empty to use the layout's default text",
    // chat, notifikasi, akun, admin
    "Belum ada channel": "No channels yet", "Mulai pesan langsung": "Start direct message", "Pesan langsung": "Direct messages",
    "Belum ada pesan. Ketik @kode atau @username untuk menyebut orang": "No messages yet. Type @code or @username to mention someone",
    "Tulis pesan… (Enter kirim, Shift+Enter baris baru": "Write a message… (Enter to send, Shift+Enter for new line",
    "chat tim, ketik @kode untuk menyebut orang": "team chat, type @code to mention someone", "Manajemen hanya membaca channel ini": "Management can only read this channel",
    "Belum ada notifikasi": "No notifications yet", "Password lama": "Current password", "Password baru": "New password",
    "Password baru (min. 8 karakter": "New password (min. 8 characters", "Password awal (min. 8": "Initial password (min. 8",
    "Tambah pengguna": "Add user", "Reset password": "Reset password", "Kode sales (3 huruf, untuk nomor ENQ": "Sales code (3 letters, for ENQ number",
    "Region (sales / RM": "Region (sales / RM", "Tim (tim support": "Team (support team", "Email (tanda tangan penawaran": "Email (quotation signature",
    "Email (dicetak di penawaran": "Email (printed on quotation", "Region / tim": "Region / team", "kosongkan kalau tidak diganti": "leave empty to keep",
    "Belum ada hari libur": "No holidays yet", "Hari di daftar ini tidak dihitung sebagai jam kerja untuk SLA dan target tim": "Days on this list don't count as business hours for SLA and team targets",
    "Hari Raya": "Holiday", "Halaman tidak ditemukan": "Page not found", "Anda tidak punya akses ke halaman atau aksi ini": "You don't have access to this page or action",
    // pesan flash yang tetap
    "Silakan login dulu": "Please sign in first", "Username atau password salah": "Wrong username or password", "Password diganti": "Password changed",
    "Password lama salah": "Current password is wrong", "Password baru minimal 8 karakter": "New password must be at least 8 characters",
    "Status diperbarui": "Status updated", "Follow-up dicatat": "Follow-up logged", "KYC disimpan": "KYC saved", "Ditandai sudah dihubungi": "Marked as contacted",
    "Tidak ada perubahan": "No changes", "Enquiry dibuka lagi": "Enquiry reopened", "Checklist PO disimpan": "PO checklist saved",
    "Request diterima": "Request accepted", "Request ditolak": "Request rejected", "Dikembalikan ke sales": "Returned to sales",
    "Colekan dikirim ke tim": "Nudge sent to team", "Request urgent disetujui": "Urgent request approved", "Request urgent ditolak": "Urgent request rejected",
    "Penawaran disetujui": "Quotation approved", "Penawaran ditolak": "Quotation rejected", "Penawaran disimpan dan ditandai terkirim": "Quotation saved and marked as sent",
    "Nama perusahaan dan produk wajib diisi": "Company name and product are required", "Isi apa yang dibicarakan": "Fill in what was discussed",
    "Isi catatan follow-up": "Fill in the follow-up note", "Komentar wajib diisi: apa yang ditunggu, apa yang berubah": "Comment required: what are we waiting for, what changed",
    "Tanda merah wajib disertai alasan": "A red flag needs a reason", "Pilih alasan kalah": "Choose a loss reason", "Pilih alasan tidak prospek": "Choose a not-prospect reason",
    "Pilih tim dan tulis kebutuhannya": "Choose a team and describe the need", "Jenis file tidak diizinkan": "File type not allowed"
  };
  // Pola dengan angka/nama di dalamnya.
  var P = [
    [/^(\d+) ditampilkan$/, "$1 shown"], [/^(\d+) hal perlu tindakan$/, "$1 items need action"],
    [/^Meja (.+)$/, "Desk · $1"], [/^Kontrol region (.+)$/, "Region control $1"], [/^Hari ini (\d\d:\d\d)$/, "Today $1"], [/^Bulan ini (.+)$/, "This month $1"],
    [/^(\d+) menang · (.+)$/, "$1 won · $2"], [/^Skor KYC (\d+)$/, "KYC score $1"], [/^(\d+) dari (\d+)$/, "$1 of $2"],
    [/^Belum dihubungi, sudah (.+) \(maks\. (\d+) jam\)$/, "Not contacted, $1 so far (max. $2 h)"],
    [/^Kontak pertama (.+) \(maks\. (\d+) jam\)$/, "First contact $1 (max. $2 h)"],
    [/^Belum dihubungi (.+)$/, "Not contacted $1"], [/^Belum ditanggapi (.+)$/, "No response $1"],
    [/^Hubungi dalam (.+)$/, "Contact within $1"], [/^Update dalam (.+)$/, "Update within $1"],
    [/^Update status telat (.+)$/, "Status update late $1"], [/^Diam (\d+) hari$/, "Silent $1 days"],
    [/^Otomatis lost dalam (\d+) hari$/, "Auto-lost in $1 days"], [/^Kawal tahap (.+)$/, "Drive stage $1"],
    [/^Lengkapi KYC \((.+)\)$/, "Complete KYC ($1)"], [/^Tunggu (.+) dari (.+)$/, "Wait for $1 from $2"],
    [/^(.+) paling lambat (.+)$/, "$1 by $2"], [/^Antrean (.+)$/, "$1 queue"], [/^Request (.+) urgent$/, "Request $1 urgent"]
  ];
  var MON = { Mei: "May", Agu: "Aug", Okt: "Oct", Des: "Dec" };
  var EDGE = /^([\s·–\-:()+*←→.,%]*)([\s\S]*?)([\s·–\-:()+*←→.,%]*)$/;

  function units(s) {
    return s.replace(/(\d+(?:\.\d+)?) jam\b/g, "$1 h").replace(/(\d+(?:\.\d+)?) hari\b/g, "$1 days").replace(/(\d+) mnt\b/g, "$1 min")
      .replace(/\b(\d{1,2}) (Mei|Agu|Okt|Des)\b/g, function (_, d, m) { return d + " " + MON[m]; });
  }
  function tr(text) {
    var t = text.trim();
    if (!t) return null;
    var m = EDGE.exec(t), core = m[2];
    if (D[core]) return text.replace(core, D[core]);
    if (D[t]) return text.replace(t, D[t]);
    for (var i = 0; i < P.length; i++) {
      var g = P[i][0].exec(t);
      if (g) return text.replace(t, units(P[i][1].replace(/\$(\d)/g, function (_, k) { return D[g[k]] || g[k]; })));
    }
    var u = units(t);
    return u !== t ? text.replace(t, u) : null;
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, KBD: 1 };
  function walk(root) {
    if (root.nodeType === 3) return node(root);
    if (root.nodeType !== 1 || SKIP[root.tagName] || root.closest("[translate=no]")) return;
    ["placeholder", "aria-label", "title"].forEach(function (a) {
      if (root.hasAttribute(a)) { var v = tr(root.getAttribute(a)); if (v) root.setAttribute(a, v); }
    });
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) { return n.nodeType === 1 && (SKIP[n.tagName] || n.getAttribute("translate") === "no") ? 2 : 1; }
    });
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) node(n);
      else ["placeholder", "aria-label", "title"].forEach(function (a) {
        if (n.hasAttribute(a)) { var v = tr(n.getAttribute(a)); if (v) n.setAttribute(a, v); }
      });
    }
  }
  function node(n) {
    var v = tr(n.nodeValue);
    if (!v || v === n.nodeValue) return;
    var p = n.parentNode;
    // Option tanpa value mengirim teksnya: kunci nilai aslinya dulu supaya data tetap Bahasa.
    if (p && p.tagName === "OPTION" && !p.hasAttribute("value")) p.setAttribute("value", p.textContent);
    n.nodeValue = v;
  }

  var html = document.documentElement, lang = localStorage.getItem("lang") === "en" ? "en" : "id";
  if (lang === "en") {
    try { walk(document.body); } finally { html.classList.remove("i18n-wait"); }
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(walk); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false");
    b.addEventListener("click", function () {
      if (b.dataset.lang === lang) return;
      localStorage.setItem("lang", b.dataset.lang);
      location.reload();
    });
  });
  document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = html.dataset.theme === "dark" ? "light" : "dark";
      html.dataset.theme = t;
      localStorage.setItem("theme", t);
    });
  });
  document.addEventListener("keydown", function (e) {
    var s = document.getElementById("gsearch");
    if (s && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); s.focus(); s.select(); }
  });
})();
