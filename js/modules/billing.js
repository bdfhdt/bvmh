/* Billing: invoice list, new invoice, invoice detail with payments, cancel, print */
(function (App) {
  var U = App.U, db = App.db, C = function (i) { return App.calc.invoice(i); };
  var METHODS = [['cash', 'نقدي'], ['card', 'بطاقة'], ['transfer', 'تحويل'], ['wallet', 'محفظة']];
  App.payMethod = function (m) { var x = METHODS.find(function (y) { return y[0] === m; }); return App.t(x ? x[1] : m); };
  App.METHODS = METHODS;
  function list(el) {
    App.page(el, 'الفواتير', 'إصدار ومتابعة فواتير المرضى والتحصيل', '<button class="btn btn-primary" id="ni">' + U.icon('plus') + App.t('فاتورة جديدة') + '</button>');
    el.querySelector('#ni').onclick = function () { App.router.go('billing/new'); };
    var box = document.createElement('div'); el.appendChild(box);
    App.table(box, { id: 'invoices', sort: 'date', dir: -1, rows: function () { return db.all('invoices').map(function (i) { var c = C(i); return Object.assign({}, i, { _total: c.total, _due: c.due, _st: c.status }); }); },
      searchText: function (i) { return i.number + ' ' + App.name('patients', i.patientId); },
      filters: [{ k: '_st', label: 'الحالة', options: [['paid', 'مدفوعة'], ['partial', 'مدفوعة جزئيًا'], ['unpaid', 'غير مدفوعة'], ['overdue', 'متأخرة'], ['cancelled', 'ملغاة']] }, { k: 'payer', label: 'الدافع', options: [['cash', 'نقدي'], ['insurance', 'تأمين']] }],
      cols: [{ k: 'number', label: 'الرقم', render: function (i) { return '<a class="semi" href="#/billing/invoice/' + i.id + '">' + U.esc(i.number) + '</a>'; } }, { k: 'date', label: 'التاريخ', render: function (i) { return U.date(i.date); } },
        { k: 'patientId', label: 'المريض', render: function (i) { return U.esc(App.name('patients', i.patientId)); }, csv: function (i) { return App.name('patients', i.patientId); } },
        { k: '_total', label: 'الإجمالي', render: function (i) { return '<span class="num">' + U.money(i._total) + '</span>'; }, csv: function (i) { return i._total.toFixed(2); } },
        { k: '_due', label: 'المتبقي', render: function (i) { return '<span class="num ' + (i._due > 0 ? 'text-danger' : '') + '">' + U.money(i._due) + '</span>'; }, csv: function (i) { return i._due; } },
        { k: '_st', label: 'الحالة', render: function (i) { return App.calc.statusBadge(i._st); } }],
      onRow: function (i) { App.router.go('billing/invoice/' + i.id); } });
  }
  function create(el) {
    App.page(el, 'فاتورة جديدة', 'اختر المريض والخدمات');
    var st = { pid: '', lines: [] }, svcs = db.all('services').filter(function (s) { return s.active !== false; });
    var card = document.createElement('div'); card.className = 'card'; el.appendChild(card);
    card.innerHTML = '<div class="form-grid"><div class="field"><label>' + App.t('المريض') + ' <span class="req">*</span></label><input id="bp" placeholder="' + App.t('ابحث بالاسم أو الهاتف') + '"></div>' +
      '<div class="field"><label>' + App.t('إضافة خدمة') + '</label><select id="bs"><option value="">' + App.t('— اختر —') + '</option>' + svcs.map(function (s) { return '<option value="' + s.id + '">' + U.esc(s.name) + ' — ' + U.money(s.price) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>' + App.t('الخصم') + '</label><input id="bd" type="number" min="0" value="0"></div><div class="field"><label>' + App.t('الضريبة %') + '</label><input id="bt" type="number" min="0" value="0"></div></div>' +
      '<div id="bl" class="mt2"></div><div class="flex between mt2"><b id="btot"></b><button class="btn btn-primary" id="bsave">' + U.icon('check') + App.t('إصدار الفاتورة') + '</button></div>';
    var $ = function (s) { return card.querySelector(s); };
    App.patientPicker($('#bp'), function (it) { st.pid = it.value; $('#bp').value = it.label; });
    function draw() {
      $('#bl').innerHTML = st.lines.length ? '<table class="tbl"><thead><tr><th>' + App.t('الخدمة') + '</th><th>' + App.t('الكمية') + '</th><th>' + App.t('السعر') + '</th><th></th></tr></thead><tbody>' + st.lines.map(function (l, i) { return '<tr><td>' + U.esc(l.name) + '</td><td><input type="number" min="1" value="' + l.qty + '" data-q="' + i + '" style="width:70px"></td><td class="num">' + U.money(l.price) + '</td><td><button class="btn btn-sm btn-ghost" data-rm="' + i + '">' + U.icon('trash', 'ic-sm') + '</button></td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty small">' + App.t('لم تتم إضافة خدمات بعد') + '</div>';
      var c = C({ items: st.lines, discount: +$('#bd').value, taxRate: +$('#bt').value }); $('#btot').textContent = App.t('الإجمالي') + ': ' + U.money(c.total);
    }
    $('#bs').onchange = function () { var s = db.get('services', this.value); if (s) st.lines.push({ serviceId: s.id, name: s.name, qty: 1, price: s.price }); this.value = ''; draw(); };
    card.addEventListener('input', function (e) { if (e.target.dataset.q) st.lines[+e.target.dataset.q].qty = Math.max(1, +e.target.value || 1); draw(); });
    card.addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) { st.lines.splice(+b.dataset.rm, 1); draw(); } });
    $('#bd').oninput = $('#bt').oninput = draw;
    $('#bsave').onclick = function () {
      if (!st.pid) return App.toast(App.t('اختر المريض'), 'error'); if (!st.lines.length) return App.toast(App.t('أضف خدمة واحدة على الأقل'), 'error');
      var inv = db.insert('invoices', { number: App.store.nextInvoiceNo(), patientId: st.pid, visitId: '', doctorId: '', date: U.today(), items: st.lines, discount: +$('#bd').value || 0, taxRate: +$('#bt').value || 0, payer: 'cash', insurerId: '', coverage: 0, notes: '', payments: [], installments: [], status: 'issued' });
      st.lines.forEach(function (l) { var s = db.get('services', l.serviceId); (s && s.bom || []).forEach(function (b) { App.calc.consume(b.itemId, b.qty * l.qty, 'استهلاك خدمة', inv.number); }); });
      App.toast(App.t('تم إصدار الفاتورة') + ' ' + inv.number); App.router.go('billing/invoice/' + inv.id);
    };
    draw();
  }
  App.payInvoice = function (id, cb) {
    var c = C(db.get('invoices', id));
    App.form.modal({ title: App.t('تسجيل دفعة'), size: 's', values: { amount: c.due, method: 'cash' }, fields: [{ k: 'amount', label: 'المبلغ', type: 'number', step: 'any', req: true, validate: function (v) { return v <= 0 || v > c.due + 0.01 ? 'المبلغ يجب أن يكون بين 0 والمتبقي' : ''; } }, { k: 'method', label: 'طريقة الدفع', type: 'select', empty: false, options: METHODS }],
      onSave: function (d) { var inv = db.get('invoices', id); db.update('invoices', id, { payments: (inv.payments || []).concat([{ id: U.uid('pay'), date: U.today(), at: new Date().toISOString(), method: d.method, amount: +d.amount, by: App.me().name }]) }); App.toast(App.t('تم تسجيل الدفعة')); if (cb) cb(); } });
  };
  function lines(i, c) {
    return '<table class="tbl"><thead><tr><th>' + App.t('الخدمة') + '</th><th>' + App.t('الكمية') + '</th><th>' + App.t('السعر') + '</th><th>' + App.t('الإجمالي') + '</th></tr></thead><tbody>' + i.items.map(function (l) { return '<tr><td>' + U.esc(l.name) + '</td><td>' + l.qty + '</td><td class="num">' + U.money(l.price) + '</td><td class="num">' + U.money(l.qty * l.price) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="mt2" style="max-width:320px;margin-inline-start:auto">' + [['الإجمالي الفرعي', c.sub], ['الخصم', -c.disc], ['الضريبة', c.tax], ['الإجمالي', c.total], ['حصة التأمين', -c.ins], ['المدفوع', -c.paid], ['المتبقي', c.due]].filter(function (r) { return r[1] || r[0] === 'الإجمالي' || r[0] === 'المتبقي'; }).map(function (r) { return '<div class="flex between small" style="padding:3px 0"><span>' + App.t(r[0]) + '</span><b class="num">' + U.money(r[1]) + '</b></div>'; }).join('') + '</div>';
  }
  function detail(el, id) {
    var i = db.get('invoices', id); if (!i) { el.innerHTML = '<div class="card empty">' + App.t('الفاتورة غير موجودة') + '</div>'; return; }
    var c = C(i), can = c.status !== 'cancelled' && c.due > 0;
    App.page(el, App.t('فاتورة') + ' ' + i.number, App.name('patients', i.patientId) + ' — ' + U.date(i.date), (can ? '<button class="btn btn-primary" id="ip">' + U.icon('cash') + App.t('تسجيل دفعة') + '</button>' : '') + '<button class="btn btn-secondary" id="ipr">' + U.icon('printer') + App.t('طباعة') + '</button>' + (c.status !== 'cancelled' && !c.paid ? '<button class="btn btn-ghost" id="ic">' + App.t('إلغاء الفاتورة') + '</button>' : '') + '<a class="btn btn-ghost" href="#/billing">' + App.t('رجوع') + '</a>');
    el.insertAdjacentHTML('beforeend', '<div class="grid" style="grid-template-columns:2fr 1fr;gap:16px"><div class="card"><div class="flex between mb2"><h3>' + App.t('البنود') + '</h3>' + App.calc.statusBadge(c.status) + '</div>' + lines(i, c) + '</div>' +
      '<div class="card"><h3 class="mb2">' + App.t('المدفوعات') + '</h3>' + ((i.payments || []).length ? i.payments.map(function (p) { return '<div class="list-row"><div class="grow"><b class="num">' + U.money(p.amount) + '</b><div class="xs muted">' + U.date(p.date) + ' · ' + App.payMethod(p.method) + '</div></div></div>'; }).join('') : '<div class="empty small">' + App.t('لا توجد مدفوعات') + '</div>') +
      ((i.installments || []).length ? '<h3 class="mt2 mb1">' + App.t('الأقساط') + '</h3>' + i.installments.map(function (x) { return '<div class="flex between small"><span>' + U.date(x.due) + '</span><b class="num">' + U.money(x.amount) + '</b></div>'; }).join('') : '') + '</div></div>');
    var re = function () { App.router.render(); };
    if (can) el.querySelector('#ip').onclick = function () { App.payInvoice(id, re); };
    el.querySelector('#ipr').onclick = function () { App.print.doc(App.t('فاتورة') + ' ' + i.number, '<p>' + App.t('المريض') + ': <b>' + U.esc(App.name('patients', i.patientId)) + '</b> — ' + U.date(i.date) + '</p>' + lines(i, c)); };
    var cb = el.querySelector('#ic'); if (cb) cb.onclick = function () { if (confirm(App.t('هل تريد إلغاء هذه الفاتورة؟'))) { db.update('invoices', id, { status: 'cancelled' }); App.toast(App.t('تم إلغاء الفاتورة')); re(); } };
  }
  App.router.add({ id: 'billing', title: 'الفواتير', icon: 'receipt', group: 'finance', render: function (el, p) { if (p[0] === 'new') return create(el); if (p[0] === 'invoice') return detail(el, p[1]); list(el); } });
})(window.App);
