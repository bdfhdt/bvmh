/* Role based access control with editable matrix */
(function (App) {
  var ROLES = { admin: 'مدير', doctor: 'طبيب', reception: 'استقبال', nurse: 'تمريض', accountant: 'محاسب', pharmacy: 'مخزن/صيدلية' };
  var DEF = {
    admin: '*',
    doctor: ['dashboard', 'patients', 'appointments', 'queue', 'visits', 'prescriptions', 'labs', 'reports', 'surveys', 'commissions'],
    reception: ['dashboard', 'patients', 'appointments', 'queue', 'billing', 'insurance', 'surveys'],
    nurse: ['dashboard', 'patients', 'queue', 'visits', 'labs'],
    accountant: ['dashboard', 'patients', 'billing', 'insurance', 'expenses', 'cashier', 'commissions', 'reports', 'hr'],
    pharmacy: ['dashboard', 'inventory', 'prescriptions', 'reports']
  };
  var R = {
    ROLES: ROLES,
    defaults: function () { var m = {}; Object.keys(DEF).forEach(function (r) { m[r] = {}; App.router.list().forEach(function (rt) { m[r][rt.id] = DEF[r] === '*' || DEF[r].indexOf(rt.id) >= 0; }); }); return m; },
    matrix: function () { return App.db.getObj('perms', null) || R.defaults(); },
    setMatrix: function (m) { App.db.setObj('perms', m); App.db.log('update', 'permissions', 'matrix'); },
    can: function (mod, user) { user = user || App.auth.user(); if (!user) return false; if (user.role === 'admin' || mod === 'profile') return true; var m = R.matrix(); return !!(m[user.role] && m[user.role][mod]); },
    roleName: function (r) { return App.t(ROLES[r] || r); }
  };
  App.rbac = R;
})(window.App);
