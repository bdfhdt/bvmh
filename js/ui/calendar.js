/* Mini month calendar widget (used beside the appointments calendar) */
(function (App) {
  var U = App.U;
  App.miniMonth = function (el, selected, onPick) {
    var cur = new Date(selected + 'T12:00:00'); cur.setDate(1);
    function draw() {
      var y = cur.getFullYear(), m = cur.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
      var names = App.i18n.lang === 'en' ? ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] : ['أح', 'إث', 'ث', 'أر', 'خ', 'ج', 'س'];
      var h = '<div class="flex between mb2"><button class="btn btn-icon btn-sm" data-m="-1" aria-label="prev">‹</button><b class="small">' + cur.toLocaleDateString(U.locale(), { month: 'long', year: 'numeric' }) + '</b><button class="btn btn-icon btn-sm" data-m="1" aria-label="next">›</button></div><div class="mini-month">' + names.map(function (n) { return '<b class="muted xs">' + n + '</b>'; }).join('');
      for (var i = 0; i < first; i++) h += '<i></i>';
      for (var d = 1; d <= days; d++) { var ds = y + '-' + U.pad(m + 1) + '-' + U.pad(d); h += '<span data-d="' + ds + '" class="' + (ds === selected ? 'sel' : '') + '" style="' + (ds === U.today() && ds !== selected ? 'color:var(--primary);font-weight:700' : '') + '">' + d + '</span>'; }
      el.innerHTML = h + '</div>';
    }
    el.onclick = function (e) { var b = e.target.closest('[data-m]'); if (b) { cur.setMonth(cur.getMonth() + +b.dataset.m); draw(); return; } var s = e.target.closest('[data-d]'); if (s) { selected = s.dataset.d; draw(); onPick(selected); } };
    draw();
  };
})(window.App);
