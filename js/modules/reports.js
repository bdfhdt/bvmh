/* Reports: revenue vs expenses by month, revenue by doctor and service, receivables aging, CSV/print */
(function (App) {
  var U = App.U, db = App.db, C = App.charts;
  App.router.add({ id: 'reports', title: 'التقارير', icon: 'chart', group: 'reports', render: function (el) {
    var T = U.today(), from0 = U.addDays(T, -90);
    App.page(el, 'التقارير', 'الأداء المالي والتشغيلي', '<input type="date" class="input" id="rf" value="' + from0 + '" style="width:auto"><input type="date" class="input" id="rt" value="' + T + '" style="width:auto"><button class="btn btn-secondary" id="rp">' + U.icon('printer') + App.t('طباعة') + '</button>');
    var body = document.createElement('div'); el.appendChild(body);
    function draw() {
      var f = el.querySelector('#rf').value, t = el.querySelector('#rt').value, inR = function (d) { return d >= f && d <= t; };
      var invs = db.all('invoices').filter(function (i) { return i.status !== 'cancelled' && inR(i.date); }), exps = db.all('expenses').filter(function (e) { return inR(e.date); });
      var pays = []; db.all('invoices').forEach(function (i) { (i.payments || []).forEach(function (p) { if (inR(p.date)) pays.push(p); }); });
      var billed = U.sum(invs, function (i) { return App.calc.invoice(i).total; }), coll = U.sum(pays, function (p) { return p.amount; }), ex = U.sum(exps, function (e) { return e.amount; });
      var months = {}; invs.forEach(function (i) { var m = i.date.slice(0, 7); months[m] = months[m] || [0, 0]; months[m][0] += App.calc.invoice(i).total; }); exps.forEach(function (e) { var m = e.date.slice(0, 7); months[m] = months[m] || [0, 0]; months[m][1] += e.amount; });
      var mk = Object.keys(months).sort();
      var byDoc = {}, bySvc = {}; invs.forEach(function (i) { var c = App.calc.invoice(i), k = i.doctorId ? App.name('doctors', i.doctorId) : App.t('غير محدد'); byDoc[k] = (byDoc[k] || 0) + c.total; i.items.forEach(function (l) { bySvc[l.name] = (bySvc[l.name] || 0) + l.qty * l.price; }); });
      var top = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8); };
      var aging = [[0, 30], [31, 60], [61, 90], [91, 99999]].map(function (r) { return U.sum(db.all('invoices').filter(function (i) { var d = Math.round((new Date(T) - new Date(i.date)) / 864e5); return i.status !== 'cancelled' && d >= r[0] && d <= r[1]; }), function (i) { return App.calc.invoice(i).due; }); });
      var row = function (l, v) { return '<div class="list-row"><span class="grow">' + U.esc(l) + '</span><b class="num">' + U.money(v) + '</b></div>'; };
      body.innerHTML = '<div class="grid kpis">' + [['المفوتر', billed], ['المحصّل', coll], ['المصروفات', ex], ['صافي الربح (نقدي)', coll - ex]].map(function (k) { return '<div class="card kpi"><div class="grow"><div class="kv num">' + U.money(k[1]) + '</div><div class="small text-2">' + App.t(k[0]) + '</div></div></div>'; }).join('') + '</div>' +
        '<div class="card mt2"><h3 class="mb2">' + App.t('الإيرادات مقابل المصروفات شهريًا') + '</h3>' + (mk.length ? C.line({ labels: mk, series: [{ name: App.t('الإيرادات'), data: mk.map(function (m) { return Math.round(months[m][0]); }) }, { name: App.t('المصروفات'), data: mk.map(function (m) { return Math.round(months[m][1]); }), color: '#F59E0B' }] }) : '<div class="empty">' + App.t('لا توجد بيانات') + '</div>') + '</div>' +
        '<div class="grid mt2" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px"><div class="card"><h3 class="mb2">' + App.t('الإيرادات حسب الطبيب') + '</h3>' + top(byDoc).map(function (x) { return row(x[0], x[1]); }).join('') + '</div><div class="card"><h3 class="mb2">' + App.t('أعلى الخدمات إيرادًا') + '</h3>' + top(bySvc).map(function (x) { return row(x[0], x[1]); }).join('') + '</div>' +
        '<div class="card"><h3 class="mb2">' + App.t('أعمار المستحقات') + '</h3>' + ['0–30', '31–60', '61–90', '90+'].map(function (l, i) { return row(l + ' ' + App.t('يوم'), aging[i]); }).join('') + '<button class="btn btn-sm btn-secondary mt2" id="rcsv">' + App.t('تصدير CSV') + '</button></div></div>';
      body.querySelector('#rcsv').onclick = function () { U.download('report-' + f + '-' + t + '.csv', U.toCSV(top(byDoc).map(function (x) { return { doctor: x[0], revenue: x[1].toFixed(2) }; }), [{ k: 'doctor', label: 'doctor' }, { k: 'revenue', label: 'revenue' }]), 'text/csv'); };
    }
    el.querySelector('#rf').onchange = el.querySelector('#rt').onchange = draw;
    el.querySelector('#rp').onclick = function () { App.print.doc(App.t('تقرير') + ' ' + el.querySelector('#rf').value + ' → ' + el.querySelector('#rt').value, body.innerHTML); };
    draw();
  } });
})(window.App);
