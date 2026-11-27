/* Toasts with progress bar and optional Undo */
(function (App) {
  App.toast = function (msg, type, undo) {
    var box = document.querySelector('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'toast ' + (type || 'success');
    var ic = { success: 'check', error: 'alert', warning: 'alert', info: 'bell' }[type || 'success'];
    t.innerHTML = App.U.icon(ic) + '<div class="grow">' + App.U.esc(msg) + '</div>' + (undo ? '<button class="btn btn-sm btn-ghost">' + App.t('تراجع') + '</button>' : '') + '<i class="bar"></i>';
    if (undo) t.querySelector('button').onclick = function () { undo(); t.remove(); };
    box.appendChild(t); setTimeout(function () { t.remove(); }, 4000);
  };
})(window.App);
