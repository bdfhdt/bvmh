/* Profile: edit own name, change password, preferences */
(function (App) {
  var U = App.U, db = App.db;
  App.router.add({ id: 'profile', title: 'الملف الشخصي', icon: 'user', group: 'system', nav: false, render: function (el) {
    var u = App.me(), p = App.store.prefs();
    App.page(el, 'الملف الشخصي', App.rbac.roleName(u.role) + ' — ' + u.username);
    var f1 = [{ k: 'name', label: 'الاسم', req: true }, { k: 'email', label: 'البريد الإلكتروني', type: 'email' }];
    var f2 = [{ k: 'old', label: 'كلمة المرور الحالية', type: 'password', req: true }, { k: 'nw', label: 'كلمة المرور الجديدة', type: 'password', req: true, validate: function (v) { return v.length < 6 ? '6 أحرف على الأقل' : ''; } }];
    var f3 = [{ k: 'lang', label: 'اللغة', type: 'select', empty: false, options: [['ar', 'العربية'], ['en', 'English']] }, { k: 'theme', label: 'الثيم', type: 'select', empty: false, options: [['light', 'فاتح'], ['dark', 'داكن']] }];
    el.insertAdjacentHTML('beforeend', '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px"><div class="card" id="p1"><h3 class="mb2">' + App.t('البيانات') + '</h3>' + App.form.html(f1, u) + '<button class="btn btn-primary mt2">' + App.t('حفظ') + '</button></div><div class="card" id="p2"><h3 class="mb2">' + App.t('تغيير كلمة المرور') + '</h3>' + App.form.html(f2) + '<button class="btn btn-primary mt2">' + App.t('تغيير') + '</button></div><div class="card" id="p3"><h3 class="mb2">' + App.t('التفضيلات') + '</h3>' + App.form.html(f3, p) + '<button class="btn btn-primary mt2">' + App.t('تطبيق') + '</button></div></div>');
    [['#p1', f1, function (d) { db.update('users', u.id, d); App.toast(App.t('تم الحفظ')); App.reshell(); App.router.render(); }], ['#p2', f2, function (d, box) { if (d.old !== App.me().password) return App.toast(App.t('كلمة المرور الحالية غير صحيحة'), 'error'); db.update('users', u.id, { password: d.nw }); App.toast(App.t('تم تغيير كلمة المرور')); U.$$('input', box).forEach(function (i) { i.value = ''; }); }], ['#p3', f3, function (d) { App.store.setPrefs(d); App.reshell(); App.router.render(); }]].forEach(function (x) { var box = el.querySelector(x[0]); App.form.bind(box, x[1]); box.querySelector('button.btn-primary:last-child').onclick = function () { var d = App.form.read(box, x[1]); if (d) x[2](d, box); }; });
  } });
})(window.App);
