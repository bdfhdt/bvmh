/* Ctrl+K command palette: pages, patients, appointments, invoices, quick commands */
(function (App) {
  var U = App.U;
  function items(q) {
    q = q.trim().toLowerCase(); var out = [];
    App.router.list().filter(function (r) { return r.nav !== false && App.rbac.can(r.id); }).forEach(function (r) { if (!q || App.t(r.title).toLowerCase().indexOf(q) >= 0 || r.title.indexOf(q) >= 0) out.push({ g: 'الصفحات', icon: r.icon, label: App.t(r.title), go: r.id }); });
    [['مريض جديد', 'plus', function () { App.quick.patient(); }], ['حجز موعد', 'calendar', function () { App.quick.appointment(); }], ['فاتورة جديدة', 'receipt', function () { App.quick.invoice(); }], ['تبديل الثيم', 'moon', function () { App.store.setPrefs({ theme: App.store.prefs().theme === 'dark' ? 'light' : 'dark' }); }], ['تبديل اللغة', 'globe', function () { App.store.setPrefs({ lang: App.i18n.lang === 'ar' ? 'en' : 'ar' }); }], ['تسجيل الخروج', 'logout', function () { App.auth.logout(); }]].forEach(function (c) { if (!q || App.t(c[0]).toLowerCase().indexOf(q) >= 0 || c[0].indexOf(q) >= 0) out.push({ g: 'أوامر سريعة', icon: c[1], label: App.t(c[0]), fn: c[2] }); });
    if (q.length >= 1) {
      if (App.rbac.can('patients')) App.db.all('patients').filter(function (p) { return (p.name + ' ' + p.phone + ' ' + p.code + ' ' + (p.nid || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 6).forEach(function (p) { out.push({ g: 'المرضى', icon: 'user', label: p.name, sub: p.code + ' · ' + p.phone, go: 'patients/' + p.id }); });
      if (App.rbac.can('appointments')) App.db.all('appointments').filter(function (a) { var p = App.db.get('patients', a.patientId); return p && (p.name.toLowerCase().indexOf(q) >= 0 || a.date.indexOf(q) >= 0); }).slice(0, 4).forEach(function (a) { var p = App.db.get('patients', a.patientId); out.push({ g: 'المواعيد', icon: 'calendar', label: p.name + ' — ' + a.date + ' ' + a.time, go: 'appointments/day/' + a.date }); });
      if (App.rbac.can('billing')) App.db.all('invoices').filter(function (i) { var p = App.db.get('patients', i.patientId); return i.number.toLowerCase().indexOf(q) >= 0 || (p && p.name.toLowerCase().indexOf(q) >= 0); }).slice(0, 4).forEach(function (i) { out.push({ g: 'الفواتير', icon: 'receipt', label: i.number, sub: U.money(i.total), go: 'billing/invoice/' + i.id }); });
    }
    return out;
  }
  App.palette = function () {
    if (document.querySelector('.palette')) return;
    var el = document.createElement('div'); el.className = 'palette'; el.innerHTML = '<div class="box" role="dialog"><input placeholder="' + App.t('ابحث عن مريض، فاتورة، صفحة أو أمر…') + '" aria-label="search"><div class="res"></div><div class="tbl-foot xs muted"><span>↑↓ ' + App.t('للتنقل') + ' · Enter ' + App.t('للفتح') + ' · Esc ' + App.t('للإغلاق') + '</span></div></div>';
    document.body.appendChild(el); var inp = el.querySelector('input'), res = el.querySelector('.res'), list = [], idx = 0;
    function draw() { list = items(inp.value); idx = Math.min(idx, Math.max(0, list.length - 1)); var g = ''; res.innerHTML = list.length ? list.map(function (it, i) { var h = (it.g !== g ? '<div class="grp">' + App.t(it.g) + '</div>' : ''); g = it.g; return h + '<div class="it' + (i === idx ? ' on' : '') + '" data-i="' + i + '">' + U.icon(it.icon || 'right') + '<span class="grow">' + U.esc(it.label) + '</span>' + (it.sub ? '<span class="xs muted">' + U.esc(it.sub) + '</span>' : '') + '</div>'; }).join('') : '<div class="empty">' + App.t('لا توجد نتائج مطابقة') + '</div>'; var on = res.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
    function run(i) { var it = list[i]; if (!it) return; close(); if (it.go) App.router.go(it.go); else it.fn(); }
    function close() { el.remove(); document.removeEventListener('keydown', key, true); }
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowDown') { idx = (idx + 1) % Math.max(1, list.length); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { idx = (idx - 1 + list.length) % Math.max(1, list.length); draw(); e.preventDefault(); } else if (e.key === 'Enter') { run(idx); e.preventDefault(); } }
    inp.addEventListener('input', function () { idx = 0; draw(); });
    res.addEventListener('click', function (e) { var d = e.target.closest('[data-i]'); if (d) run(+d.dataset.i); });
    el.addEventListener('mousedown', function (e) { if (e.target === el) close(); });
    document.addEventListener('keydown', key, true); draw(); inp.focus();
  };
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (App.auth.user()) App.palette(); } });
})(window.App);
