/* Hash router: #/module/param1/param2 */
(function (App) {
  var routes = [], current = null;
  var R = {
    add: function (r) { routes.push(r); },
    list: function () { return routes; },
    find: function (id) { return routes.find(function (r) { return r.id === id; }); },
    go: function (path) { var h = '#/' + String(path).replace(/^#?\/?/, ''); if (location.hash === h) R.render(); else location.hash = h; },
    parse: function () { var h = location.hash.replace(/^#\/?/, '').split('?')[0]; var p = h.split('/'); return { id: p[0] || 'dashboard', params: p.slice(1).map(decodeURIComponent) }; },
    current: function () { return current; },
    render: function () {
      var loc = R.parse(), r = R.find(loc.id), el = document.getElementById('view');
      if (!el) return;
      if (!r) { r = R.find('dashboard'); loc.params = []; }
      if (current && current.cleanup) { try { current.cleanup(); } catch (e) { } }
      current = { route: r, params: loc.params, cleanup: null };
      App.events.emit('route', current);
      if (!App.rbac.can(r.id)) { el.innerHTML = '<div class="card empty"><img src="assets/img/illustrations/no-results.svg" alt=""><h2>' + App.t('لا تملك صلاحية الوصول لهذه الصفحة') + '</h2><p class="mt1">' + App.t('تواصل مع مدير النظام لتعديل صلاحيات دورك.') + '</p></div>'; return; }
      document.title = App.t(r.title) + ' | ' + App.store.settings().name;
      el.innerHTML = '';
      try { var c = r.render(el, loc.params); if (typeof c === 'function') current.cleanup = c; } catch (e) { console.error(e); el.innerHTML = '<div class="card">' + App.t('حدث خطأ أثناء عرض الصفحة') + ': ' + App.U.esc(e.message) + '</div>'; }
      window.scrollTo(0, 0);
    }
  };
  window.addEventListener('hashchange', function () { R.render(); });
  App.router = R;
})(window.App);
