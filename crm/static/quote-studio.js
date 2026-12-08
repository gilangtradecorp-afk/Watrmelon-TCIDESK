const KEY = 'tci-quotation-draft';
// Default wording per model, taken from the newest quotation of each model in source-files.
const TEXT = {
  1: {terms: ''},
  2: {intro: 'Hereby detailed our offer for your enquiries,',
      terms: 'Price exclude VAT, Ex Works Depo Tradecorp Cakung, price also can change without notice, please confirm your booking\nCustomer will issue purchase order for this transaction\nFull payment before container unit release\nItems or Service that hasn’t been mentioned in this Letter, will be charged in different addendum\nPT Tradecorp Indonesia will issue an invoice for this transaction\nThis offering letter expired in {valid} working days upon received'},
  3: {intro: 'Bersama ini kami sampaikan penawaran harga yang sangat kompetitif untuk hal di bawah ini :',
      payment: 'Full payment 100% sebelum unit dirilis dari depo PT. Tradecorp Indonesia.',
      terms: 'Validasi Penawaran : {valid} hari.\nHarga di atas belum termasuk PPN dan pajak lainnya (jika ada).\nHarga di atas belum termasuk sewa alat (forklift / crane) untuk penurunan unit di lokasi pembeli.\nSyarat dan ketentuan lainnya mengikuti standard syarat & ketentuan yang berlaku di PT. Tradecorp Indonesia dalam perjanjian kontrak beli maupun sewa.'},
  4: {intro: 'We are pleased to provide the following quotation.\nSome additional notes supplied below for certain parts.',
      payment: 'DP 50 % and balance before delivery container',
      terms: 'Price excluded PPN\nPrice eks Tradecorp Jakarta. Price exclude mobilization to customer location.\nPrice include lift on at depo Tradecorp Jakarta'},
  5: {intro: 'Hereby enclosed our competitive price offer for your container needs, we offer your request based on our stock;',
      payment: '30 Days Invoice',
      terms: 'Quotation Validity : {valid} Days\nPrice can change without further notice\nPlease kindly review our proposed drawing, specification & photos as a reference to your finished product\nOther Items & Service not mentioned in this offer will be charged in different addendum\nPrice Exclude Indonesia VAT {vat}% and other tax (if any)\nSite coordination & unit escort are excluded from this quotation\nAny other terms and condition are subject to PT Tradecorp Indonesia.',
      spec: 'Main Construction :\n1 x 20’GP second hand shipping container in good cargo worthy condition.\nCeiling frames and inside wall frames are constructed from 40mm x 40mm zincalume hollow box.\nCeilings are clad in 3mm white melamine.\nElectrical System :\n1 x MCB box with trip switches and ELCB.\nCabling and wiring to Indonesian standards.\nPainting :\nExterior color is decided by customer.'},
  6: {terms: 'Material supply price only\nExclude any other works (civil, MEP etc)\nPrice exclude VAT {vat}% and any other tax'},
  7: {intro: 'Good day, we hope you are well,\nPlease kindly find our commercial offer as below :',
      payment: '100% After Work Finished',
      terms: 'Price exclude VAT and any other tax\nAny change of agreement will be subject to Variation Order'},
};
const BLANK = () => ({
  model: '1', company: '', address: '', attn: '', email: '', phone: '', customerId: '',
  date: new Date().toISOString().slice(0, 10), validDays: 7, ref: '', subject: '', project: '',
  incoterms: 'EXW', shipVia: '', top: 'Due on receipt', comments: 'Purchase',
  taxRate: 11, other: 0,
  sName: '', sTitle: 'Sales & Marketing PT Tradecorp Indonesia', // signer comes from the CRM user, never hard-coded
  sMobile: '', sEmail: '',
  items: [{section: '', desc: '', qty: 1, unit: 'unit', price: 0, note: ''}],
  t: JSON.parse(JSON.stringify(TEXT)),
});

// In the CRM the quote comes from the server (#crm-quote); standalone it is a browser draft.
const CRM = (() => { const el = document.getElementById('crm-quote'); return el ? JSON.parse(el.textContent) : null; })();
const C = CRM && CRM.crm;
let q = BLANK();
if (CRM) {
  Object.assign(q, CRM.state);
  for (const m in TEXT) { // RM terms (or the layout default), payment and rental lines from the CRM, locked
    const lang = C.lang[m], pay = C.payment[lang];
    const head = [...C.extra[lang], ...(['1', '2', '6'].includes(m) && pay ? [(lang === 'id' ? 'Pembayaran: ' : 'Payment: ') + pay] : [])];
    q.t[m].payment = pay;
    q.t[m].terms = [...head, C.terms[lang] ?? TEXT[m].terms].filter(Boolean).join('\n');
  }
  if (C.intro != null) q.t[q.model].intro = C.intro;
  if (C.spec != null) q.t['5'].spec = C.spec;
} else {
  try { Object.assign(q, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {} // draft is a convenience only
  for (const m in TEXT) q.t[m] = Object.assign({}, TEXT[m], q.t[m]);
}

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const num = v => Number(v) || 0;
const fmt = n => new Intl.NumberFormat('id-ID').format(Math.round(n));
const rp = n => 'Rp ' + fmt(n);
const qf = n => new Intl.NumberFormat('id-ID', {maximumFractionDigits: 3}).format(num(n));
const amount = it => Math.round(num(it.qty) * num(it.price)); // whole rupiah per line so lines add up to the total
function totals(d) {
  if (C) return {subtotal: C.subtotal, disc: C.disc, after: C.after, tax: C.tax, total: C.total}; // CRM numbers as stored
  const subtotal = d.items.reduce((s, it) => s + amount(it), 0);
  const tax = Math.round(subtotal * num(d.taxRate) / 100);
  return {subtotal, disc: 0, after: subtotal, tax, total: subtotal + tax + num(d.other)};
}
const isId = () => (C ? C.lang[q.model] : {1: 'id', 3: 'id', 6: 'id'}[q.model] || 'en') === 'id';
const discRows = (span, m = fmt) => { const t = totals(q); return t.disc ? `<tr><td colspan="${span}" class="r">${isId() ? 'Diskon' : 'Discount'} ${esc(C.discount_pct)}%</td><td class="r">- ${m(t.disc)}</td></tr>
  <tr class="tot"><td colspan="${span}" class="r">${isId() ? 'Total setelah diskon' : 'Total after discount'}</td><td class="r">${m(t.after)}</td></tr>` : ''; };
const discNote = () => { const t = totals(q); return t.disc ? `<p><b>${isId() ? 'Diskon' : 'Discount'} ${esc(C.discount_pct)}%</b>: ${rp(t.subtotal)} – ${rp(t.disc)} = <b>${rp(t.after)}</b> ${isId() ? '(belum termasuk PPN)' : '(excluding VAT)'}</p>` : ''; };
if (!C) console.assert(totals({items: [{qty: 2, price: 100}, {qty: 1, price: 50}], taxRate: 11, other: 5}).total === 283, 'totals self-check failed');

const day = (iso, loc, add = 0) => { const d = new Date(iso + 'T00:00'); if (isNaN(d)) return ''; d.setDate(d.getDate() + add);
  return d.toLocaleDateString(loc, {day: 'numeric', month: 'long', year: 'numeric'}); };
const fill = s => esc(s).replaceAll('{valid}', esc(q.validDays)).replaceAll('{vat}', esc(q.taxRate));
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const list = (s, tag = 'ul') => { const l = lines(s); return l.length ? `<${tag}>${l.map(x => `<li>${fill(x)}</li>`).join('')}</${tag}>` : ''; };
const paras = s => lines(s).map(x => `<p>${fill(x)}</p>`).join('');
const kv = rows => `<table class="kv">${rows.filter(r => String(r[1] ?? '').trim()).map(([k, v]) => `<tr><td>${k}</td><td>:</td><td>${v}</td></tr>`).join('')}</table>`;
const multi = s => esc(s).replace(/\n/g, '<br>');
const items = () => q.items.filter(it => it.desc || num(it.price));
const sign = (closing, withCompany) => `<div class="sign"><p>${closing}</p>${withCompany ? '<p><b>PT. Tradecorp Indonesia</b></p>' : ''}<div class="gap"></div>
  <p><b>${esc(q.sName)}</b><br>${esc(q.sTitle)}${q.sMobile ? `<br>Mobile : ${esc(q.sMobile)}` : ''}${q.sEmail ? `<br>Email : ${esc(q.sEmail)}` : ''}</p></div>`;

function sections() { // keeps first-seen order
  const m = new Map();
  for (const it of items()) { const k = it.section || ''; if (!m.has(k)) m.set(k, []); m.get(k).push(it); }
  return [...m];
}
function boqTable(h) {
  let n = 0, rows = '';
  for (const [sec, its] of sections()) {
    const named = sections().some(([s]) => s), label = sec || 'General';
    if (named) rows += `<tr class="sec"><td colspan="6">${esc(label)}</td></tr>`;
    rows += its.map(it => `<tr><td class="c">${++n}</td><td>${esc(it.desc)}${it.note ? `<br><small>${esc(it.note)}</small>` : ''}</td><td class="r">${qf(it.qty)}</td><td class="c">${esc(it.unit)}</td><td class="r">${fmt(num(it.price))}</td><td class="r">${fmt(amount(it))}</td></tr>`).join('');
    if (named) rows += `<tr class="tot"><td colspan="5" class="r">Sub total ${esc(label)}</td><td class="r">${fmt(its.reduce((s, it) => s + amount(it), 0))}</td></tr>`;
  }
  return `<table class="t"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows}
    <tr class="tot"><td colspan="5" class="r">TOTAL (IDR)</td><td class="r">${fmt(totals(q).subtotal)}</td></tr>${discRows(5)}</table>`;
}

const R = {
  1() { const t = totals(q);
    return `<div class="two"><div>${kv([['Perusahaan', `<b>${esc(q.company)}</b>${q.address ? '<br>' + multi(q.address) : ''}`], ['Attn.', esc(q.attn)], ['Dari', 'PT Tradecorp Indonesia'], ['Hal', esc(q.subject)], ['Quotation#', esc(q.ref)]])}</div>
      <div><h1>Quotation</h1>${kv([['DATE', day(q.date, 'en-GB')], ['Customer ID', esc(q.customerId)], ['Quotation valid until', day(q.date, 'en-GB', num(q.validDays))], ['Prepared by', esc(q.sName)]])}</div></div>
      <p>Comments or Special Instructions: ${esc(q.comments)}</p>
      <table class="t ev"><tr><th>SALESPERSON</th><th>P.O. NUMBER</th><th>SHIP DATE</th><th>SHIP VIA</th><th>INCOTERMS</th><th>T.O.P</th></tr>
        <tr><td class="c">${esc(q.sName.split(' ')[0])}</td><td></td><td></td><td class="c">${esc(q.shipVia)}</td><td class="c">${esc(q.incoterms)}</td><td class="c">${esc(q.top)}</td></tr></table>
      <table class="t"><tr><th>QUANTITY</th><th>DESCRIPTION</th><th>UNIT PRICE</th><th>TAXABLE?</th><th>AMOUNT (IDR)</th></tr>
        ${items().map(it => `<tr><td class="c">${qf(it.qty)}</td><td>${esc(it.desc)}${it.note ? `<br><small>${esc(it.note)}</small>` : ''}</td><td class="r">${fmt(num(it.price))}</td><td class="c">T</td><td class="r">${fmt(amount(it))}</td></tr>`).join('')}
        <tr class="tot"><td colspan="4" class="r">SUBTOTAL</td><td class="r">${fmt(t.subtotal)}</td></tr>${discRows(4)}
        <tr><td colspan="4" class="r">TAX RATE</td><td class="r">${esc(q.taxRate)}%</td></tr>
        <tr><td colspan="4" class="r">SALES TAX</td><td class="r">${fmt(t.tax)}</td></tr>
        <tr><td colspan="4" class="r">OTHER</td><td class="r">${fmt(num(q.other))}</td></tr>
        <tr class="tot"><td colspan="4" class="r">TOTAL</td><td class="r">${fmt(t.total)}</td></tr></table>
      ${list(q.t[1].terms)}
      <p class="foot">If you have any questions concerning this quotation, ${esc(q.sName)} ${esc(q.sMobile)}, ${esc(q.sEmail)}<br><b>THANK YOU FOR YOUR BUSINESS!</b></p>`; },

  2() { return `${kv([['Perusahaan', esc(q.company)], ['Attn', esc(q.attn)], ['Tanggal', day(q.date, 'id-ID')], ['Dari', 'PT Tradecorp Indonesia'], ['Hal', esc(q.subject)], ['Quotation#', esc(q.ref)]])}
      <p>Dear ${esc(q.attn || 'Sir/Madam')},</p>${paras(q.t[2].intro)}
      <h3>Price of The Container</h3>
      <table class="t"><tr><th>Container</th><th>Qty</th><th>Price/Unit</th><th>Lead Time</th></tr>
        ${items().map(it => `<tr><td>${esc(it.desc)}</td><td class="c nw">${qf(it.qty)} ${esc(it.unit)}</td><td class="r">${rp(num(it.price))}</td><td>${esc(it.note)}</td></tr>`).join('')}</table>${discNote()}
      <h3>Terms and Condition</h3>${list(q.t[2].terms)}
      <div class="keep"><p>Should you have any question please contact me at my email ${esc(q.sEmail)} or phone number ${esc(q.sMobile)}.</p>
      <p>Thank you for your attention and kind consideration</p>${sign('Best Regards,')}</div>`; },

  3() { return `${kv([['To', `<b>${esc(q.company)}</b>${q.address ? '<br>' + multi(q.address) : ''}`], ['Attn.', esc(q.attn)], ['Email', esc(q.email)], ['Mobile', esc(q.phone)], ['Tanggal', day(q.date, 'id-ID')], ['Reff.', esc(q.ref)], ['Re.', esc(q.subject)]])}
      <p>Yang terhormat ${esc(q.attn || 'Bapak/Ibu')} di tempat,</p>${paras(q.t[3].intro)}
      <table class="t"><tr><th>No.</th><th>Macam dan Uraian Pekerjaan</th><th>Jumlah</th><th>Harga Unit</th><th>Harga Total</th></tr>
        ${items().map((it, i) => `<tr><td class="c">${i + 1}</td><td>${esc(it.desc)}${it.note ? `<br><small>${esc(it.note)}</small>` : ''}</td><td class="c nw">${qf(it.qty)} ${esc(it.unit)}</td><td class="r">${rp(num(it.price))}</td><td class="r">${rp(amount(it))}</td></tr>`).join('')}
        <tr class="tot"><td colspan="4" class="r">Total</td><td class="r">${rp(totals(q).subtotal)}</td></tr>${discRows(4, rp)}</table>
      <h3>Termin Pembayaran :</h3>${paras(q.t[3].payment)}
      <div class="keep"><h3>Syarat &amp; Ketentuan :</h3>${list(q.t[3].terms)}${sign('Hormat kami,', true)}</div>`; },

  4() { return `${kv([['Company', esc(q.company)], ['ATTN', esc(q.attn)], ['DATE', day(q.date, 'en-GB')], ['From', 'PT. Tradecorp Indonesia'], ['RE', esc(q.subject)], ['Quotation #', esc(q.ref)]])}
      <p>Dear ${esc(q.attn || 'Sir/Madam')},</p>${paras(q.t[4].intro)}
      <p>Please contact ${esc(q.sName)} if further explanation is required.</p>
      <h3>1. Selling Price</h3>
      <table class="t"><tr><th>No</th><th>Type of container</th><th>Quantity<br>(unit)</th><th>Selling Price /<br>unit (Rp)</th><th>Subtotal Selling<br>Price (Rp)</th></tr>
        ${items().map((it, i) => `<tr><td class="c">${i + 1}</td><td>${esc(it.desc)}${it.note ? `<br><small>${esc(it.note)}</small>` : ''}</td><td class="c">${qf(it.qty)}</td><td class="r">${fmt(num(it.price))}</td><td class="r">${fmt(amount(it))}</td></tr>`).join('')}
        <tr class="tot"><td colspan="4" class="r">Total</td><td class="r">${fmt(totals(q).subtotal)}</td></tr>${discRows(4)}</table>
      <h3>2. Term &amp; Condition:</h3>${list(q.t[4].terms)}
      <div class="keep"><h3>3. Term of payment :</h3>${paras(q.t[4].payment)}
      <h3>4. Quotation validation: ${esc(q.validDays)} days</h3>${sign('Thanks &amp; best regards,')}</div>`; },

  5() { const spec = lines(q.t[5].spec);
    return `${kv([['Client', esc(q.company)], ['Attn.', esc(q.attn)], ['Email', esc(q.email)], ['Date', day(q.date, 'en-GB')], ['Ref', esc(q.ref || q.subject)]])}
      <p>Dear ${esc(q.attn || 'Sir/Madam')},</p>${paras(q.t[5].intro)}
      ${items().map((it, i) => `<h3>${i + 1}. ${esc(it.desc)} :</h3>${kv([['Unit Quantity', `${qf(it.qty)} ${esc(it.unit)}`], ['Unit Availability', esc(it.note)], ['Unit Price', `${rp(num(it.price))},-/ Unit (Exclude Indonesian VAT &amp; Other Tax)`], ['Total Price', `${rp(amount(it))},- (Exclude Indonesian VAT &amp; Other Tax)`]])}`).join('')}
      ${discNote()}
      <h3>Terms Of Payment :</h3>${paras(q.t[5].payment)}
      <div class="keep"><h3>Terms &amp; Conditions :</h3>${list(q.t[5].terms)}${sign('Respectfully yours,', true)}</div>
      ${spec.length ? `<div class="pb"><h3>TECHNICAL SPECIFICATION</h3><ul>${spec.map(l => /:$/.test(l) ? `</ul><h3>${esc(l)}</h3><ul>` : `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}`; },

  6() { return `<h1 style="text-align:center">QUOTATION SHEET</h1>
      ${kv([['Project', (q.project || q.subject) && `<b>${esc(q.project || q.subject)}</b>`], ['Customer', esc(q.company)], ['Attn.', esc(q.attn)], ['Date', day(q.date, 'en-GB')], ['Ref', esc(q.ref)]])}
      ${boqTable(['NO', 'ITEM', 'VOLUME', 'SATUAN', 'HARGA SATUAN', 'TOTAL PRICE'])}
      <div class="keep"><h3>Noted</h3>${list(q.t[6].terms, 'ol')}${sign('Best Regards,')}</div>`; },

  7() { const secs = sections();
    return `<h1 style="text-align:center">COMMERCIAL OFFER</h1>
      ${kv([['Owner', esc(q.company)], ['Project', (q.project || q.subject) && `<b>${esc(q.project || q.subject)}</b>`], ['Ref', esc(q.ref)]])}
      <p>Dear ${esc(q.attn || 'Sir/Madam')},</p>${paras(q.t[7].intro)}
      <h3>Terms &amp; Condition :</h3>${list(q.t[7].terms, 'ol')}
      <h3>Terms of Payment :</h3>${paras(q.t[7].payment)}
      <h3>EXECUTIVE SUMMARY</h3>
      <table class="t"><tr><th>NO.</th><th>DESCRIPTION</th><th>COST IMPACT (IDR)</th></tr>
        ${secs.map(([s, its], i) => `<tr><td class="c">${i + 1}</td><td>${esc(s || 'General')}</td><td class="r">${fmt(its.reduce((a, it) => a + amount(it), 0))}</td></tr>`).join('')}
        <tr class="tot"><td colspan="2" class="r">TOTAL</td><td class="r">${fmt(totals(q).subtotal)}</td></tr>${discRows(2)}</table>
      <p>Thank you,</p>${sign(`Best Regards,<br>${day(q.date, 'en-GB')}`)}
      <div class="pb"><h3>BILL OF QUANTITY</h3>${boqTable(['NO', 'DESCRIPTION', 'QTY', 'UNIT', 'UNIT PRICE (IDR)', 'TOTAL PRICE (IDR)'])}</div>`; },
};

function render() {
  const bad = paginate(R[q.model]());
  const n = $$('.sheet').length;
  $('#pinfo').textContent = `${n} page${n > 1 ? 's' : ''} · A4`;
  $('#pinfo').className = bad.length ? '' : 'ok';
  $('#warn').textContent = bad.length ? `⚠ Page ${[...new Set(bad)].join(', ')}: some text is taller or wider than the page and is cut off – shorten it.` : '';
  fit();
  if (!CRM) try { localStorage.setItem(KEY, JSON.stringify(q)); } catch (e) {}
}

// Lay the document out on fixed A4 sheets – the same sheets that print – so the preview is the PDF.
// Returns the page numbers where something could not be fitted.
function paginate(html) {
  const box = $('#sheets'), lh = $('#bg').src, bad = [];
  box.style.zoom = 1; box.innerHTML = '';
  const src = document.createElement('div'); src.innerHTML = html;
  let body;
  const over = () => body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1;
  const flag = () => { bad.push(box.children.length); body.parentNode.classList.add('bad'); };
  const newPage = () => {
    const prev = body, s = document.createElement('div');
    s.className = 'sheet';
    s.innerHTML = `<img class="lh" alt="" src="${lh}"><div class="body"></div>`;
    box.append(s); body = s.lastChild;
    const last = prev?.lastElementChild; // a heading never stays alone at the bottom of a page
    if (last && /^H[1-3]$/.test(last.tagName) && prev.children.length > 1) body.append(last);
  };
  const splitTable = t => { // continue long tables on the next page with the header row repeated
    const rows = [...t.rows], head = rows[0]?.querySelector('th') ? rows.shift() : null;
    let cur;
    const start = () => { cur = t.cloneNode(false); if (head) cur.append(head.cloneNode(true)); body.append(cur); };
    start();
    for (const r of rows) {
      cur.append(r);
      if (!over()) continue;
      r.remove();
      if (cur.rows.length === (head ? 1 : 0)) cur.remove(); // not even one row fitted: start the table on the next page
      newPage(); start(); cur.append(r);
      if (over()) flag();
    }
  };
  const place = el => {
    if (el.classList.contains('pb') && body.children.length) newPage();
    body.append(el);
    if (!over()) return;
    el.remove();
    if (el.tagName === 'TABLE' && el.classList.contains('t')) return splitTable(el);
    if (body.children.length) { newPage(); body.append(el); if (!over()) return; el.remove(); }
    if (el.tagName === 'DIV' && el.children.length) return [...el.children].forEach(place); // taller than a page: split its parts
    body.append(el); flag();
  };
  newPage();
  [...src.children].forEach(place);
  return bad;
}
function fit() {
  const box = $('#sheets'), z = $('#zoom').value, s = $('.sheet');
  box.style.zoom = z === 'fit' ? Math.min(1, ($('#pane').clientWidth - 32) / s.offsetWidth) : z;
}

function itemRows() {
  const sec = q.model === '6' || q.model === '7', ro = C ? ' readonly' : '';
  const noteLabel = {2: 'Lead time', 5: 'Availability'}[q.model] || 'Remark';
  $('#items').innerHTML = `<tr>${sec ? '<th>Section</th>' : ''}<th>Description</th><th>Qty</th><th>Unit</th><th>Unit price</th><th>${noteLabel}</th><th></th></tr>` +
    q.items.map((it, i) => `<tr>${sec ? `<td><input data-i="${i}" data-f="section" value="${esc(it.section)}" aria-label="Section"${C && !C.can_save ? ' readonly' : ''}></td>` : ''}
      <td><input data-i="${i}" data-f="desc" value="${esc(it.desc)}" aria-label="Description"${ro}></td>
      <td><input class="q" type="number" data-i="${i}" data-f="qty" value="${esc(it.qty)}" aria-label="Quantity"${ro}></td>
      <td><input class="u" data-i="${i}" data-f="unit" value="${esc(it.unit)}" aria-label="Unit"${ro}></td>
      <td><input class="n" type="number" data-i="${i}" data-f="price" value="${esc(it.price)}" aria-label="Unit price"${ro}></td>
      <td><input data-i="${i}" data-f="note" value="${esc(it.note)}" aria-label="${noteLabel}"${ro}></td>
      <td>${C ? '' : `<button type="button" class="x" title="Remove item" onclick="delItem(${i})">×</button>`}</td></tr>`).join('');
}
function addItem() { const last = q.items.at(-1) || {}; q.items.push({section: last.section || '', desc: '', qty: 1, unit: last.unit || 'unit', price: 0, note: ''}); itemRows(); render(); }
function delItem(i) { q.items.splice(i, 1); if (!q.items.length) q.items = BLANK().items; itemRows(); render(); }

function syncForm() { // push state into the form and show only the fields this model prints
  $$('[data-k]').forEach(el => el.value = q[el.dataset.k] ?? '');
  $$('[data-t]').forEach(el => el.value = q.t[q.model][el.dataset.t] ?? '');
  $$('[data-m]').forEach(el => el.hidden = !el.dataset.m.split(' ').includes(q.model));
  itemRows();
  if (C) lockForm();
}

// ---------------- CRM mode: what the seller may change, saving back to the CRM
const EDITABLE = ['model', 'attn', 'subject', 'address', 'customerId', 'project', 'incoterms', 'shipVia', 'comments'];
function lockForm() {
  $$('[data-k]').forEach(el => el.disabled = !(C.can_save || el.dataset.k === 'model') || !EDITABLE.includes(el.dataset.k));
  $$('[data-t]').forEach(el => el.disabled = !C.can_save || !['intro', 'spec'].includes(el.dataset.t));
  $$('#form button[onclick="addItem()"]').forEach(b => b.hidden = true);
}
function setupCRM() {
  const sel = $('[data-k="model"]'), allowed = new Set([...C.layouts, q.model]);
  [...sel.options].forEach(o => { if (!allowed.has(o.value)) o.remove(); });
  if (C.status !== 'sent') {
    document.body.classList.add('draft');
    $('.pri').disabled = true;
    $('#savest').innerHTML = `<span class="draftmsg">${C.status === 'waiting' ? 'DRAFT – menunggu persetujuan RM, belum bisa dicetak' : 'Ditolak RM – buat revisi baru'}</span>`;
  }
  addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
}
let dirty = false;
function markDirty() {
  if (!C || !C.can_save) return;
  dirty = true;
  if (C.status === 'sent') { $('#savest').textContent = 'Belum disimpan ke CRM'; $('#savest').className = 'dirty'; }
}
async function saveCRM() {
  const doc = {attn: q.attn, subject: q.subject, address: q.address, customerId: q.customerId, project: q.project,
    incoterms: q.incoterms, shipVia: q.shipVia, comments: q.comments, intro: q.t[q.model].intro || ''};
  if (q.model === '5') doc.spec = q.t['5'].spec || '';
  if (C.boq.includes(q.model)) doc.sections = q.items.map(it => it.section || '');
  const b = $('#savebtn'); b.disabled = true;
  try {
    const r = await fetch(C.save_url, {method: 'POST', credentials: 'same-origin', body: JSON.stringify({layout: q.model, doc}),
      headers: {'Content-Type': 'application/json', 'X-CSRFToken': $('meta[name="csrf-token"]').content}});
    const res = await r.json().catch(() => ({}));
    if (!r.ok || !res.ok) throw new Error(res.error || `HTTP ${r.status}`);
    dirty = false;
    if (C.status === 'sent') { $('#savest').textContent = 'Tersimpan di CRM'; $('#savest').className = ''; }
  } catch (err) {
    alert('Gagal menyimpan ke CRM: ' + err.message);
  } finally { b.disabled = false; }
}
function resetAll() {
  if (!confirm('Start a new quotation? The current draft will be cleared.')) return;
  const model = q.model; q = BLANK(); q.model = model; syncForm(); render();
}
$('#form').addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.k) { q[d.k] = e.target.value; if (d.k === 'model') syncForm(); }
  else if (d.t) q.t[q.model][d.t] = e.target.value;
  else if (d.f) q.items[d.i][d.f] = e.target.value;
  markDirty();
  render();
});
addEventListener('resize', fit);
$('#zoom').addEventListener('change', fit);
if (C) setupCRM();
syncForm(); render(); fit();
