/* Role-aware dashboard with KPIs and charts */
(function (App) {
  var U = App.U, C = App.charts;
  function kpi(icon, label, value, delta, spark, color) { return '<div class="card kpi"><span class="kic" style="' + (color ? 'background:color-mix(in srgb,' + color + ' 15%,transparent);color:' + color : '') + '">' + U.icon(icon, 'ic-lg') + '</span><div class="grow"><div class="kv">' + value + '</div><div class="small text-2">' + App.t(label) + '</div>' + (delta != null ? '<div class="kd ' + (delta >= 0 ? 'up' : 'down') + '">' + (delta >= 0 ? '▲' : '▼') + ' ' + Math.abs(delta) + '%</div>' : '') + '</div>' + (spark ? C.spark(spark, color) : '') + '</div>'; }
  function revenueByDay(days) { var out = []; for (var i = days - 1; i >= 0; i--) { var d = U.addDays(U.today(), -i); out.push(U.sum(App.db.all('invoices'), function (inv) { return U.sum((inv.payments || []).filter(function (p) { return p.date === d; }), function (p) { return p.amount; }); })); } return out; }
  App.router.add({ id: 'dashboard', title: 'لوحة التحكم', icon: 'home', group: 'main', render: function (el) {
    var u = App.me(), T = U.today(), db = App.db, myDoc = App.myDoctorId();
    var appts = db.all('appointments').filter(function (a) { return a.date === T && (!myDoc || a.doctorId === myDoc); });
    var yAppts = db.all('appointments').filter(function (a) { return a.date === U.addDays(T, -1) && (!myDoc || a.doctorId === myDoc); }).length;
    var waiting = db.all('queue').filter(function (q) { return q.date === T && q.status === 'waiting' && (!myDoc || q.doctorId === myDoc); }).length;
    var rev = revenueByDay(30), todayRev = rev[29], yRev = rev[28];
    var newPts = db.all('patients').filter(function (p) { return (p.createdAt || '').slice(0, 10) >= U.addDays(T, -30); }).length;
    var pct = function (a, b) { return b ? Math.round((a - b) / b * 100) : 0; };
    App.page(el, 'مرحبًا، ' + u.name.split(' ').slice(0, 2).join(' '), 'ملخص اليوم ' + U.date(T) + ' — ' + App.rbac.roleName(u.role));
    var k = '';
    if (u.role === 'accountant') {
      var dueAll = U.sum(db.all('invoices'), function (i) { return App.calc.invoice(i).due; }), expM = U.sum(db.all('expenses').filter(function (e) { return e.date.slice(0, 7) === T.slice(0, 7); }), function (e) { return e.amount; });
      k = kpi('cash', 'إيرادات اليوم', U.money(todayRev), pct(todayRev, yRev), rev.slice(-10)) + kpi('wallet', 'إيرادات 30 يوم', U.money(U.sum(rev)), null, rev) + kpi('receipt', 'مستحقات غير محصلة', U.money(dueAll), null, null, '#DC2626') + kpi('briefcase', 'مصروفات الشهر', U.money(expM), null, null, '#F59E0B');
    } else if (u.role === 'pharmacy') {
      var low = db.all('items').filter(function (i) { return App.calc.itemQty(i) <= i.min; }).length, exp = db.all('items').filter(function (i) { return (i.batches || []).some(function (b) { return b.qty && b.exp <= U.addDays(T, 60); }); }).length;
      k = kpi('box', 'عدد الأصناف', db.all('items').length) + kpi('alert', 'أصناف منخفضة', low, null, null, '#F59E0B') + kpi('clock', 'قاربت على الانتهاء', exp, null, null, '#DC2626') + kpi('pill', 'روشتات لم تُصرف', db.all('prescriptions').filter(function (r) { return !r.dispensed; }).length, null, null, '#8B5CF6');
    } else {
      k = kpi('calendar', myDoc ? 'مواعيدي اليوم' : 'مواعيد اليوم', appts.length, pct(appts.length, yAppts), null) + kpi('clock', 'المنتظرون الآن', waiting, null, null, '#8B5CF6') + (u.role === 'doctor' ? kpi('stethoscope', 'زيارات منتهية اليوم', appts.filter(function (a) { return a.status === 'done'; }).length, null, null, '#16A34A') : kpi('cash', 'إيرادات اليوم', U.money(todayRev), pct(todayRev, yRev), rev.slice(-10))) + kpi('users', 'مرضى جدد (30 يوم)', newPts, null, null, '#3B82F6');
    }
    el.insertAdjacentHTML('beforeend', '<div class="grid g4">' + k + '</div>');
    var svc = U.groupBy(db.all('invoices').reduce(function (a, i) { return a.concat(i.items); }, []), function (x) { return App.name('services', x.serviceId, 'category'); });
    var labels = Object.keys(svc), data = labels.map(function (l) { return svc[l].length; });
    var rLabels = []; for (var i = 29; i >= 0; i--) rLabels.push(U.addDays(T, -i).slice(5));
    var showFin = App.rbac.can('billing') || App.rbac.can('reports');
    el.insertAdjacentHTML('beforeend', '<div class="grid mt2" style="grid-template-columns:2fr 1fr">' + (showFin ? '<div class="card"><div class="card-h"><h3>' + App.t('الإيرادات آخر 30 يومًا') + '</h3><span class="badge b-primary nodot">' + U.money(U.sum(rev)) + '</span></div>' + C.line({ labels: rLabels, series: [{ name: App.t('الإيرادات'), data: rev }], area: true }) + '</div>' : '<div class="card"><div class="card-h"><h3>' + App.t('المواعيد آخر 14 يومًا') + '</h3></div>' + (function () { var l = [], d = []; for (var i = 13; i >= 0; i--) { var day = U.addDays(T, -i); l.push(day.slice(5)); d.push(db.all('appointments').filter(function (a) { return a.date === day && (!myDoc || a.doctorId === myDoc); }).length); } return C.bar({ labels: l, data: d }); })() + '</div>') + '<div class="card"><div class="card-h"><h3>' + App.t('توزيع الخدمات') + '</h3></div>' + C.donut({ labels: labels, data: data }) + '</div></div>');
    var up = appts.filter(function (a) { return ['booked', 'confirmed', 'arrived', 'inside'].indexOf(a.status) >= 0; }).sort(function (a, b) { return a.time < b.time ? -1 : 1; }).slice(0, 8);
    var lowItems = db.all('items').filter(function (i) { return App.calc.itemQty(i) <= i.min; }).slice(0, 6);
    var tasks = [];
    if (App.rbac.can('queue')) tasks.push(['queue', 'clock', 'فتح غرفة الانتظار']); if (App.rbac.can('appointments')) tasks.push(['appointments', 'calendar', 'تقويم المواعيد']); if (App.rbac.can('visits') && myDoc) tasks.push(['visits', 'stethoscope', 'بدء زيارة']); if (App.rbac.can('billing')) tasks.push(['billing/new', 'receipt', 'فاتورة جديدة']); if (App.rbac.can('cashier')) tasks.push(['cashier', 'cash', 'الخزينة']); if (App.rbac.can('inventory')) tasks.push(['inventory', 'box', 'المخزون']); if (App.rbac.can('reports')) tasks.push(['reports', 'chart', 'التقارير']);
    el.insertAdjacentHTML('beforeend', '<div class="grid g3 mt2"><div class="card"><div class="card-h"><h3>' + App.t('مواعيد اليوم القادمة') + '</h3><a href="#/appointments/day/' + T + '" class="small">' + App.t('عرض الكل') + '</a></div>' + (up.length ? up.map(function (a) { return '<div class="list-row"><b class="num" style="width:48px">' + a.time + '</b><div class="grow"><div class="semi small">' + U.esc(App.name('patients', a.patientId)) + '</div><div class="xs muted">' + U.esc(App.name('doctors', a.doctorId)) + ' · ' + U.esc(App.name('services', a.serviceId)) + '</div></div>' + U.stBadge(a.status) + '</div>'; }).join('') : '<div class="empty">' + App.t('لا توجد مواعيد قادمة اليوم') + '</div>') + '</div>' +
      '<div class="card"><div class="card-h"><h3>' + App.t('تنبيهات المخزون') + '</h3><a href="#/inventory" class="small">' + App.t('المخزون') + '</a></div>' + (lowItems.length ? lowItems.map(function (i) { var q = App.calc.itemQty(i); return '<div class="list-row"><span class="grow small">' + U.esc(i.name) + '</span><span class="badge b-warning">' + q + ' / ' + i.min + '</span></div>'; }).join('') : '<div class="empty">' + App.t('المخزون بحالة جيدة') + '</div>') + '</div>' +
      '<div class="card"><div class="card-h"><h3>' + App.t('مهام سريعة') + '</h3></div><div class="grid g2">' + tasks.map(function (t) { return '<a class="btn btn-secondary" href="#/' + t[0] + '">' + U.icon(t[1]) + App.t(t[2]) + '</a>'; }).join('') + '</div></div></div>');
  } });
})(window.App);
