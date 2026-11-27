/* Tabs component */
(function (App) {
  App.tabs = function (el, tabs, active) {
    var cur = active && tabs.some(function (t) { return t.id === active; }) ? active : tabs[0].id;
    el.innerHTML = '<div class="tabs" role="tablist">' + tabs.map(function (t) { return '<button class="tab" role="tab" data-t="' + t.id + '">' + App.t(t.label) + (t.count != null ? ' <span class="badge nodot">' + t.count + '</span>' : '') + '</button>'; }).join('') + '</div><div class="tab-body"></div>';
    function show(id) { cur = id; App.U.$$('.tabs>.tab', el).forEach(function (b) { b.classList.toggle('on', b.dataset.t === id); b.setAttribute('aria-selected', b.dataset.t === id); }); var body = el.querySelector('.tab-body'); body.innerHTML = ''; tabs.find(function (t) { return t.id === id; }).render(body); }
    el.querySelector('.tabs').onclick = function (e) { var b = e.target.closest('.tab'); if (b) show(b.dataset.t); };
    show(cur); return { show: show, current: function () { return cur; } };
  };
})(window.App);
