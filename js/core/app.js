/* App shell: sidebar, topbar, notifications, quick actions, boot */
(function (App) {
  var U = App.U;
  var GROUPS = [['main', 'الرئيسية'], ['patients', 'المرضى والمواعيد'], ['medical', 'الطبي'], ['finance', 'المالية'], ['stock', 'المخزون'], ['hr', 'الموارد البشرية'], ['reports', 'التقارير'], ['system', 'الإعدادات']];
  App.version = '1.0.0';
  App.page = function (el, title, sub, actions) { el.insertAdjacentHTML('afterbegin', '<div class="page-head"><div><h1>' + App.t(title) + '</h1>' + (sub ? '<p>' + App.t(sub) + '</p>' : '') + '</div><div class="flex flex-wrap">' + (actions || '') + '</div></div>'); };
  App.name = function (col, id, f) { var x = App.db.get(col, id); return x ? x[f || 'name'] : '—'; };
  App.me = function () { return App.auth.user(); };
  App.myDoctorId = function () { var u = App.me(); return u && u.role === 'doctor' ? u.doctorId : ''; };

  // ---- Notifications (computed)
  App.notifications = function () {
    var T = U.today(), now = U.toMin(U.nowTime()), out = [];
    if (App.rbac.can('appointments')) App.db.all('appointments').filter(function (a) { return a.date === T && ['booked', 'confirmed'].indexOf(a.status) >= 0 && U.toMin(a.time) - now >= 0 && U.toMin(a.time) - now <= 90; }).forEach(function (a) { out.push({ id: 'apt-' + a.id, icon: 'calendar', cls: 'b-info', text: App.t('موعد قريب') + ': ' + App.name('patients', a.patientId) + ' ' + a.time, go: 'appointments/day/' + T }); });
    if (App.rbac.can('inventory')) App.db.all('items').forEach(function (it) { var q = App.calc.itemQty(it); if (q <= it.min) out.push({ id: 'low-' + it.id + '-' + q, icon: 'box', cls: 'b-warning', text: App.t('مخزون منخفض') + ': ' + it.name + ' (' + q + ')', go: 'inventory' }); (it.batches || []).forEach(function (b) { if (b.qty > 0 && b.exp <= U.addDays(T, 60)) out.push({ id: 'exp-' + it.id + b.no, icon: 'alert', cls: 'b-danger', text: App.t('صلاحية قاربت على الانتهاء') + ': ' + it.name + ' ' + b.exp, go: 'inventory' }); }); });
    if (App.rbac.can('billing')) App.db.all('invoices').forEach(function (i) { if (App.calc.invoice(i).status === 'overdue') out.push({ id: 'ovd-' + i.id, icon: 'receipt', cls: 'b-danger', text: App.t('فاتورة متأخرة') + ': ' + i.number + ' — ' + App.name('patients', i.patientId), go: 'billing/invoice/' + i.id }); });
    var read = App.db.getObj('notifRead', []); out.forEach(function (n) { n.read = read.indexOf(n.id) >= 0; });
    return out;
  };
  function bell() { var n = App.notifications().filter(function (x) { return !x.read; }).length; var b = document.getElementById('bellN'); if (b) { b.textContent = n > 99 ? '99+' : n; b.classList.toggle('hidden', !n); } }
  function openNotifs(anchor) {
    var ex = document.getElementById('notifDD'); if (ex) { ex.remove(); return; }
    var list = App.notifications(), dd = document.createElement('div'); dd.className = 'dd'; dd.id = 'notifDD'; dd.style.cssText = 'top:58px;inset-inline-end:60px;width:380px;max-height:70vh;overflow:auto;position:fixed';
    dd.innerHTML = '<div class="flex between" style="padding:6px 8px"><b>' + App.t('الإشعارات') + '</b><button class="btn btn-sm btn-ghost" style="width:auto" data-all>' + App.t('تعليم الكل كمقروء') + '</button></div>' + (list.length ? list.slice(0, 60).map(function (n) { return '<a data-go="' + n.go + '" data-id="' + n.id + '" style="' + (n.read ? 'opacity:.55' : '') + '"><span class="badge nodot ' + n.cls + '" style="padding:6px">' + U.icon(n.icon, 'ic-sm') + '</span><span class="grow small">' + U.esc(n.text) + '</span>' + (n.read ? '' : '<i style="width:8px;height:8px;border-radius:50%;background:var(--primary)"></i>') + '</a>'; }).join('') : '<div class="empty">' + App.t('لا توجد إشعارات') + '</div>');
    dd.onclick = function (e) { var read = App.db.getObj('notifRead', []); if (e.target.closest('[data-all]')) { App.db.setObj('notifRead', read.concat(list.map(function (n) { return n.id; }))); dd.remove(); bell(); return; } var a = e.target.closest('[data-go]'); if (a) { read.push(a.dataset.id); App.db.setObj('notifRead', read); dd.remove(); bell(); App.router.go(a.dataset.go); } };
    document.body.appendChild(dd);
  }

  // ---- Quick actions used across modules (set by modules)
  App.quick = { patient: function () { App.router.go('patients/new'); }, appointment: function () { App.router.go('appointments'); }, invoice: function () { App.router.go('billing/new'); } };

  function navHtml() {
    var r = App.router.list().filter(function (x) { return x.nav !== false && App.rbac.can(x.id); }), cur = App.router.parse().id, collapsed = App.db.getObj('navCollapsed', []);
    return GROUPS.map(function (g) { var it = r.filter(function (x) { return x.group === g[0]; }); if (!it.length) return ''; return '<div class="sb-group' + (collapsed.indexOf(g[0]) >= 0 ? ' collapsed' : '') + '" data-g="' + g[0] + '"><button>' + App.t(g[1]) + U.icon('chevron', 'ic-sm') + '</button><div class="sb-items">' + it.map(function (x) { return '<a class="sb-link' + (x.id === cur ? ' active' : '') + '" href="#/' + x.id + '" title="' + U.esc(App.t(x.title)) + '">' + U.icon(x.icon) + '<span>' + App.t(x.title) + '</span></a>'; }).join('') + '</div></div>'; }).join('');
  }
  function shell() {
    var u = App.me(), s = App.store.settings(), p = App.store.prefs();
    document.getElementById('root').innerHTML =
      '<div class="app' + (p.mini ? ' mini' : '') + '" id="app"><div class="sb-backdrop" data-close-sb></div><aside class="sidebar"><div class="sb-head"><img src="' + (s.logo || 'assets/img/logo.svg') + '" alt=""><b>' + U.esc(s.name) + '</b></div><nav class="sb-nav" id="nav">' + navHtml() + '</nav>' +
      '<div class="sb-user" id="userCard">' + U.avatar(u.name, u.avatar) + '<div class="grow"><div class="semi small">' + U.esc(u.name) + '</div><div class="xs muted">' + App.rbac.roleName(u.role) + '</div></div>' + U.icon('dots') + '</div></aside>' +
      '<div class="main"><header class="topbar"><button class="btn btn-icon" id="sbToggle" aria-label="menu">' + U.icon('menu') + '</button><div class="crumbs" id="crumbs"></div>' +
      '<div class="top-search" id="openPalette" role="button" tabindex="0">' + U.icon('search') + '<span>' + App.t('بحث شامل…') + '</span><kbd>Ctrl K</kbd></div>' +
      '<div style="position:relative"><button class="btn btn-primary btn-sm" id="quickNew">' + U.icon('plus') + '<span class="hide-m">' + App.t('جديد') + '</span></button></div>' +
      '<button class="btn btn-icon" id="langBtn" title="' + App.t('اللغة') + '"><b class="xs">' + (App.i18n.lang === 'ar' ? 'EN' : 'ع') + '</b></button>' +
      '<button class="btn btn-icon" id="themeBtn" title="' + App.t('الثيم') + '">' + U.icon(p.theme === 'dark' ? 'sun' : 'moon') + '</button>' +
      '<button class="btn btn-icon badge-dot" id="bellBtn" aria-label="notifications">' + U.icon('bell') + '<i id="bellN" class="hidden"></i></button>' +
      '<a href="#/profile" class="hide-m">' + U.avatar(u.name, u.avatar) + '</a></header>' +
      '<main class="content" id="view"></main><footer class="footer"><span>' + U.esc(s.name) + ' — Clinic ERP v' + App.version + '</span><span>' + U.icon('check', 'ic-sm') + ' ' + App.t('محفوظ محليًا') + ' · ' + App.t('الجلسة') + ': <span id="sessLeft">—</span></span></footer></div></div>';
    var app = document.getElementById('app');
    document.getElementById('sbToggle').onclick = function () { if (window.innerWidth <= 900) app.classList.toggle('mobile-open'); else { app.classList.toggle('mini'); App.store.setPrefs({ mini: app.classList.contains('mini') }); } };
    app.querySelector('[data-close-sb]').onclick = function () { app.classList.remove('mobile-open'); };
    document.getElementById('nav').onclick = function (e) { var g = e.target.closest('.sb-group>button'); if (g) { var grp = g.parentElement; grp.classList.toggle('collapsed'); var c = App.db.getObj('navCollapsed', []).filter(function (x) { return x !== grp.dataset.g; }); if (grp.classList.contains('collapsed')) c.push(grp.dataset.g); App.db.setObj('navCollapsed', c); } if (e.target.closest('.sb-link')) app.classList.remove('mobile-open'); };
    document.getElementById('openPalette').onclick = App.palette;
    document.getElementById('openPalette').onkeydown = function (e) { if (e.key === 'Enter') App.palette(); };
    document.getElementById('langBtn').onclick = function () { App.store.setPrefs({ lang: App.i18n.lang === 'ar' ? 'en' : 'ar' }); };
    document.getElementById('themeBtn').onclick = function () { App.store.setPrefs({ theme: App.store.prefs().theme === 'dark' ? 'light' : 'dark' }); shell(); App.router.render(); };
    document.getElementById('bellBtn').onclick = function () { openNotifs(); };
    document.getElementById('quickNew').onclick = function (e) { var ex = document.getElementById('quickDD'); if (ex) { ex.remove(); return; } var dd = document.createElement('div'); dd.className = 'dd'; dd.id = 'quickDD'; dd.style.cssText = 'top:44px;inset-inline-end:0'; var opts = [['appointments', 'calendar', 'موعد جديد', 'appointment'], ['patients', 'user', 'مريض جديد', 'patient'], ['billing', 'receipt', 'فاتورة جديدة', 'invoice'], ['queue', 'clock', 'حضور بدون موعد', 'walkin']].filter(function (o) { return App.rbac.can(o[0]); }); dd.innerHTML = opts.map(function (o) { return '<button data-q="' + o[3] + '">' + U.icon(o[1]) + App.t(o[2]) + '</button>'; }).join(''); dd.onclick = function (ev) { var b = ev.target.closest('[data-q]'); if (b) { dd.remove(); App.quick[b.dataset.q](); } }; e.currentTarget.parentElement.appendChild(dd); };
    document.getElementById('userCard').onclick = function (e) { var ex = document.getElementById('userDD'); if (ex) { ex.remove(); return; } var dd = document.createElement('div'); dd.className = 'dd'; dd.id = 'userDD'; dd.style.cssText = 'bottom:64px;inset-inline-start:8px'; dd.innerHTML = '<a href="#/profile">' + U.icon('user') + App.t('الملف الشخصي') + '</a><button data-a="lang">' + U.icon('globe') + App.t('تبديل اللغة') + '</button><button data-a="theme">' + U.icon('moon') + App.t('تبديل الثيم') + '</button><button data-a="out">' + U.icon('logout') + App.t('تسجيل الخروج') + '</button>'; dd.onclick = function (ev) { var a = ev.target.closest('[data-a]'); dd.remove(); if (!a) return; if (a.dataset.a === 'lang') App.store.setPrefs({ lang: App.i18n.lang === 'ar' ? 'en' : 'ar' }); if (a.dataset.a === 'theme') { App.store.setPrefs({ theme: App.store.prefs().theme === 'dark' ? 'light' : 'dark' }); shell(); App.router.render(); } if (a.dataset.a === 'out') App.auth.logout(); }; e.currentTarget.appendChild(dd); };
    bell();
  }
  document.addEventListener('click', function (e) { ['notifDD', 'quickDD', 'userDD'].forEach(function (id) { var d = document.getElementById(id); if (d && !d.contains(e.target) && !e.target.closest('#bellBtn,#quickNew,#userCard')) d.remove(); }); });
  App.events.on('route', function (c) { var nav = document.getElementById('nav'); if (nav) nav.innerHTML = navHtml(); var cr = document.getElementById('crumbs'); if (cr && c.route) { var g = GROUPS.find(function (x) { return x[0] === c.route.group; }); cr.innerHTML = App.t('الرئيسية') + ' / ' + (g ? App.t(g[1]) + ' / ' : '') + '<b>' + App.t(c.route.title) + '</b>'; } bell(); });
  App.events.on('lang', function () { shell(); App.router.render(); });
  App.events.on('db:change', U.debounce(bell, 300));
  App.events.on('settings', function () { if (document.getElementById('app')) { shell(); App.router.render(); } });
  App.reshell = shell;
  App.boot = function () {
    App.ensureSeed();
    if (!App.auth.guard()) return;
    App.store.applyPrefs();
    shell(); App.auth.startTimer();
    if (!location.hash) location.hash = '#/dashboard'; else App.router.render();
    setInterval(bell, 60000);
  };
})(window.App);
