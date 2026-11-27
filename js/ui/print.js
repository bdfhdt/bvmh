/* Print helper: renders a document with clinic header into .print-area and calls window.print */
(function (App) {
  var U = App.U;
  App.print = {
    header: function (title) { var s = App.store.settings(); return '<div class="doc-head"><div class="flex"><img src="' + (s.logo || 'assets/img/logo.svg') + '" alt=""><div><b style="font-size:16px">' + U.esc(s.name) + '</b><div class="xs">' + U.esc(s.printHeader || '') + '</div><div class="xs">' + U.esc(s.address) + ' — ' + U.esc(s.phone) + '</div></div></div><div style="text-align:end"><b style="font-size:16px">' + U.esc(App.t(title)) + '</b><div class="xs">' + U.dt(new Date()) + '</div></div></div>'; },
    doc: function (title, bodyHtml, opt) {
      opt = opt || {}; var a = document.querySelector('.print-area'); if (!a) { a = document.createElement('div'); a.className = 'print-area'; document.body.appendChild(a); }
      a.innerHTML = '<div class="doc ' + (opt.thermal ? 'thermal' : '') + '" dir="' + document.documentElement.dir + '">' + App.print.header(title) + bodyHtml + '</div>';
      setTimeout(function () { window.print(); }, 60);
    },
    table: function (title, cols, rows, extra) { App.print.doc(title, (extra || '') + '<table><thead><tr>' + cols.map(function (c) { return '<th>' + U.esc(App.t(c.label)) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + cols.map(function (c) { return '<td>' + (c.csv ? U.esc(c.csv(r)) : U.esc(r[c.k])) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'); }
  };
})(window.App);
