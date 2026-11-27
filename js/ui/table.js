/* Data table: search, filters, sort, paging, column chooser, bulk select, CSV export, skeleton + empty state */
(function (App) {
  var U = App.U;
  App.table = function (el, o) {
    var st = { q: '', sort: o.sort || null, dir: o.dir || 1, page: 0, size: o.pageSize || 10, filters: {}, sel: {} };
    var prefKey = 'cols_' + (o.id || 'x'); var hidden = App.db.getObj(prefKey, o.hiddenCols || []);
    function rows() {
      var r = (typeof o.rows === 'function' ? o.rows() : o.rows).slice();
      if (st.q) { var q = st.q.toLowerCase(); r = r.filter(function (x) { return (o.searchText ? o.searchText(x) : JSON.stringify(x)).toLowerCase().indexOf(q) >= 0; }); }
      (o.filters || []).forEach(function (f) { var v = st.filters[f.k]; if (v) r = r.filter(function (x) { return f.test ? f.test(x, v) : String(x[f.k]) === v; }); });
      if (st.sort) { var c = o.cols.find(function (c) { return c.k === st.sort; }); var g = c && c.sortVal ? c.sortVal : function (x) { return x[st.sort]; }; r.sort(function (a, b) { var A = g(a), B = g(b); if (A == null) A = ''; if (B == null) B = ''; return (typeof A === 'number' && typeof B === 'number' ? A - B : String(A).localeCompare(String(B), 'ar')) * st.dir; }); }
      return r;
    }
    function draw() {
      if (!document.body.contains(el)) return;
      var all = rows(), pages = Math.max(1, Math.ceil(all.length / st.size)); if (st.page >= pages) st.page = pages - 1;
      var view = all.slice(st.page * st.size, (st.page + 1) * st.size), cols = o.cols.filter(function (c) { return hidden.indexOf(c.k) < 0; });
      var selIds = Object.keys(st.sel).filter(function (k) { return st.sel[k]; });
      el.querySelector('.bulkbar').classList.toggle('hidden', !selIds.length);
      el.querySelector('.bulk-n').textContent = selIds.length + ' ' + App.t('محدد');
      el.querySelector('thead').innerHTML = '<tr>' + (o.selectable ? '<th style="width:36px"><input type="checkbox" data-all aria-label="all"></th>' : '') + cols.map(function (c) { return '<th data-s="' + c.k + '">' + App.t(c.label) + (st.sort === c.k ? (st.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + (o.actions ? '<th></th>' : '') + '</tr>';
      el.querySelector('tbody').innerHTML = view.length ? view.map(function (r) { return '<tr data-id="' + U.esc(r.id) + '"' + (o.onRow ? ' class="click"' : '') + '>' + (o.selectable ? '<td><input type="checkbox" data-sel' + (st.sel[r.id] ? ' checked' : '') + '></td>' : '') + cols.map(function (c) { return '<td class="' + (c.cls || '') + '">' + (c.render ? c.render(r) : U.esc(r[c.k])) + '</td>'; }).join('') + (o.actions ? '<td class="nowrap">' + o.actions(r) + '</td>' : '') + '</tr>'; }).join('') : '<tr><td colspan="99"><div class="empty"><img src="assets/img/illustrations/' + (st.q ? 'no-results' : 'empty') + '.svg" alt=""><div class="semi">' + App.t(st.q ? 'لا توجد نتائج مطابقة' : (o.emptyText || 'لا توجد بيانات بعد')) + '</div>' + (o.emptyAction && !st.q ? '<button class="btn btn-primary mt2" data-empty>' + App.t(o.emptyAction.label) + '</button>' : '') + '</div></td></tr>';
      el.querySelector('.tbl-info').textContent = App.t('عرض') + ' ' + (all.length ? st.page * st.size + 1 : 0) + '–' + Math.min(all.length, (st.page + 1) * st.size) + ' ' + App.t('من') + ' ' + all.length;
      el.querySelector('.pg').innerHTML = '<button class="btn btn-sm btn-secondary" data-pg="-1"' + (st.page ? '' : ' disabled') + ' aria-label="prev">‹</button><span class="small">' + (st.page + 1) + ' / ' + pages + '</span><button class="btn btn-sm btn-secondary" data-pg="1"' + (st.page < pages - 1 ? '' : ' disabled') + ' aria-label="next">›</button>';
      if (o.after) o.after(el);
    }
    el.innerHTML = '<div class="tbl-wrap"><div class="tbl-tools">' + (o.search !== false ? '<input class="input" data-q placeholder="' + App.t('بحث…') + '" style="min-width:200px">' : '') +
      (o.filters || []).map(function (f) { return '<select class="input" data-flt="' + f.k + '"><option value="">' + App.t(f.label) + ': ' + App.t('الكل') + '</option>' + (typeof f.options === 'function' ? f.options() : f.options).map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<option value="' + U.esc(v) + '">' + U.esc(App.t(l)) + '</option>'; }).join('') + '</select>'; }).join('') +
      '<span class="grow"></span>' + (o.tools || '') + '<div style="position:relative"><button class="btn btn-sm btn-secondary" data-cols>' + U.icon('list') + ' ' + App.t('الأعمدة') + '</button></div><button class="btn btn-sm btn-secondary" data-csv>' + U.icon('download') + ' CSV</button></div>' +
      '<div class="bulkbar hidden"><span class="bulk-n"></span>' + (o.bulk || []).map(function (b, i) { return '<button class="btn btn-sm btn-secondary" data-bulk="' + i + '">' + App.t(b.label) + '</button>'; }).join('') + '<button class="btn btn-sm btn-ghost" data-clr>' + App.t('إلغاء التحديد') + '</button></div>' +
      '<div class="tbl-scroll"><table class="tbl"><thead></thead><tbody></tbody></table></div><div class="tbl-foot"><span class="tbl-info"></span><div class="flex"><select class="input" data-size style="height:32px;width:auto" aria-label="rows">' + [10, 25, 50, 100].map(function (n) { return '<option' + (n === st.size ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><div class="flex pg"></div></div></div></div>';
    var qi = el.querySelector('[data-q]'); if (qi) qi.addEventListener('input', U.debounce(function () { st.q = qi.value; st.page = 0; draw(); }, 150));
    el.addEventListener('change', function (e) { var t = e.target;
      if (t.dataset.flt) { st.filters[t.dataset.flt] = t.value; st.page = 0; draw(); }
      if (t.hasAttribute('data-size')) { st.size = +t.value; st.page = 0; draw(); }
      if (t.hasAttribute('data-sel')) { st.sel[t.closest('tr').dataset.id] = t.checked; draw(); }
      if (t.hasAttribute('data-all')) { U.$$('tbody tr[data-id]', el).forEach(function (tr) { st.sel[tr.dataset.id] = t.checked; }); draw(); }
    });
    el.addEventListener('click', function (e) { var t = e.target;
      var th = t.closest('th[data-s]'); if (th) { var k = th.dataset.s; if (st.sort === k) st.dir *= -1; else { st.sort = k; st.dir = 1; } draw(); return; }
      var pg = t.closest('[data-pg]'); if (pg) { st.page += +pg.dataset.pg; draw(); return; }
      if (t.closest('[data-csv]')) { U.download((o.id || 'export') + '.csv', U.toCSV(rows(), o.cols.filter(function (c) { return c.k; }).map(function (c) { return { k: c.k, label: App.t(c.label), csv: c.csv }; })), 'text/csv;charset=utf-8'); return; }
      if (t.closest('[data-cols]')) { var ex = el.querySelector('.dd'); if (ex) { ex.remove(); return; } var dd = document.createElement('div'); dd.className = 'dd'; dd.style.insetInlineEnd = '0'; dd.innerHTML = o.cols.map(function (c) { return '<label class="check" style="padding:6px 8px;display:flex"><input type="checkbox" data-col="' + c.k + '"' + (hidden.indexOf(c.k) < 0 ? ' checked' : '') + '> ' + App.t(c.label) + '</label>'; }).join(''); dd.onchange = function (ev) { ev.stopPropagation(); var k = ev.target.dataset.col; hidden = ev.target.checked ? hidden.filter(function (h) { return h !== k; }) : hidden.concat(k); App.db.setObj(prefKey, hidden); draw(); }; t.closest('[data-cols]').parentElement.appendChild(dd); return; }
      var bb = t.closest('[data-bulk]'); if (bb) { var ids = Object.keys(st.sel).filter(function (k) { return st.sel[k]; }); o.bulk[+bb.dataset.bulk].fn(ids, function () { st.sel = {}; draw(); }); return; }
      if (t.closest('[data-clr]')) { st.sel = {}; draw(); return; }
      if (t.closest('[data-empty]')) { o.emptyAction.fn(); return; }
      if (t.closest('button,a,input,select,label,.dd')) return;
      var tr = t.closest('tr[data-id]'); if (tr && o.onRow) o.onRow(tr.dataset.id);
    });
    el.querySelector('tbody').innerHTML = [1, 2, 3, 4].map(function () { return '<tr><td colspan="99"><div class="skel"></div></td></tr>'; }).join('');
    setTimeout(draw, 80);
    return { refresh: draw, rows: rows };
  };
})(window.App);
