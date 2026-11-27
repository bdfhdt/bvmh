/* Modal + confirm + prompt (Esc, backdrop click, focus trap) */
(function (App) {
  function open(o) {
    var ov = document.createElement('div'); ov.className = 'overlay' + (o.drawer ? ' drawer' : '');
    ov.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true"><div class="modal-h"><h3>' + App.U.esc(o.title || '') + '</h3><button class="btn btn-icon btn-sm" data-x aria-label="close">' + App.U.icon('x') + '</button></div><div class="modal-b"></div>' + ((o.actions && o.actions.length) ? '<div class="modal-f"></div>' : '') + '</div>';
    var body = ov.querySelector('.modal-b');
    if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    var api = { el: ov, body: body, close: close };
    (o.actions || []).forEach(function (a) { var b = document.createElement('button'); b.className = 'btn ' + (a.cls || 'btn-secondary'); b.textContent = App.t(a.label); b.onclick = function () { if (a.fn) { var r = a.fn(api, b); if (r === false) return; } if (!a.keep) close(); }; ov.querySelector('.modal-f').appendChild(b); });
    function key(e) { if (!document.body.contains(ov)) return; var tops = document.querySelectorAll('.overlay'); if (tops[tops.length - 1] !== ov) return; if (e.key === 'Escape') close(); if (e.key === 'Tab') { var f = App.U.$$('button,input,select,textarea,a[href]', ov).filter(function (x) { return !x.disabled && x.offsetParent; }); if (!f.length) return; var first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); } } }
    var closed = false;
    function close() { if (closed) return; closed = true; document.removeEventListener('keydown', key); ov.remove(); if (o.onClose) o.onClose(); }
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    ov.querySelector('[data-x]').onclick = close;
    document.addEventListener('keydown', key);
    document.body.appendChild(ov);
    setTimeout(function () { var f = ov.querySelector('.modal-b input:not([type=checkbox]),.modal-b select,.modal-b textarea'); if (f) f.focus(); }, 30);
    if (o.onOpen) o.onOpen(api);
    return api;
  }
  App.modal = {
    open: open,
    confirm: function (msg, opt) { opt = opt || {}; return new Promise(function (res) { var done = false; open({ title: opt.title || App.t('تأكيد'), size: 's', body: '<p>' + App.U.esc(msg) + '</p>', actions: [{ label: 'إلغاء' }, { label: opt.ok || 'تأكيد', cls: opt.danger === false ? 'btn-primary' : 'btn-danger', fn: function () { done = true; res(true); } }], onClose: function () { if (!done) res(false); } }); }); },
    prompt: function (title, label, def) { return new Promise(function (res) { var v = null; open({ title: title, size: 's', body: '<div class="field"><label>' + App.U.esc(label) + '</label><input id="pv" value="' + App.U.esc(def || '') + '"></div>', actions: [{ label: 'إلغاء' }, { label: 'حفظ', cls: 'btn-primary', fn: function (m) { v = m.body.querySelector('#pv').value; } }], onClose: function () { res(v); } }); }); }
  };
})(window.App);
