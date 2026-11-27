/* Session auth with inactivity timeout */
(function (App) {
  var SK = 'cerp_session', timer;
  var A = {
    user: function () { try { var s = JSON.parse(sessionStorage.getItem(SK) || localStorage.getItem(SK)); if (!s) return null; return App.db.get('users', s.uid) || null; } catch (e) { return null; } },
    login: function (username, password, remember) {
      var u = App.db.all('users').find(function (x) { return x.username === String(username).trim().toLowerCase(); });
      if (!u || u.password !== password) return { ok: false, msg: 'اسم المستخدم أو كلمة المرور غير صحيحة' };
      if (!u.active) return { ok: false, msg: 'الحساب معطّل، تواصل مع المدير' };
      var s = JSON.stringify({ uid: u.id, at: Date.now() });
      localStorage.removeItem(SK); sessionStorage.removeItem(SK);
      (remember ? localStorage : sessionStorage).setItem(SK, s);
      App.db.update('users', u.id, { lastLogin: new Date().toISOString() });
      App.db.log('login', 'session', u.name);
      return { ok: true, user: u };
    },
    logout: function (reason) { var u = A.user(); if (u) App.db.log('logout', 'session', u.name); localStorage.removeItem(SK); sessionStorage.removeItem(SK); location.href = 'login.html' + (reason ? '?r=' + reason : ''); },
    guard: function () { if (!A.user()) { location.replace('login.html'); return false; } return true; },
    startTimer: function () {
      var mins = +App.store.settings().sessionMinutes || 30, last = Date.now(), warned = false;
      ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { last = Date.now(); warned = false; }, { passive: true }); });
      clearInterval(timer);
      timer = setInterval(function () {
        var left = mins * 60000 - (Date.now() - last);
        var el = document.getElementById('sessLeft'); if (el) el.textContent = Math.max(0, Math.ceil(left / 60000)) + ' ' + App.t('دقيقة');
        if (left < 60000 && !warned) { warned = true; App.toast(App.t('ستنتهي الجلسة خلال دقيقة لعدم النشاط'), 'warning'); }
        if (left <= 0) A.logout('timeout');
      }, 5000);
    }
  };
  App.auth = A;
})(window.App);
