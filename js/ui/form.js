/* Form builder: fields → html, live validation, read values; autocomplete helper */
(function (App) {
  var U = App.U;
  function opts(f, v) { var o = typeof f.options === 'function' ? f.options() : (f.options || []); return (f.empty !== false ? '<option value="">' + App.t('— اختر —') + '</option>' : '') + o.map(function (x) { var val = Array.isArray(x) ? x[0] : x, lab = Array.isArray(x) ? x[1] : x; return '<option value="' + U.esc(val) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + U.esc(App.t(lab)) + '</option>'; }).join(''); }
  function field(f, v) {
    if (v == null) v = f.def != null ? (typeof f.def === 'function' ? f.def() : f.def) : '';
    var id = 'f_' + f.k, lab = '<label for="' + id + '">' + App.t(f.label) + (f.req ? ' <span class="req">*</span>' : '') + '</label>', inp;
    switch (f.type) {
      case 'select': inp = '<select id="' + id + '" name="' + f.k + '">' + opts(f, v) + '</select>'; break;
      case 'textarea': inp = '<textarea id="' + id + '" name="' + f.k + '" maxlength="' + (f.max || 1000) + '" placeholder="' + U.esc(App.t(f.ph || '')) + '">' + U.esc(v) + '</textarea><span class="help" data-count>' + String(v).length + '/' + (f.max || 1000) + '</span>'; break;
      case 'switch': return '<div class="field" data-f="' + f.k + '"><label>' + App.t(f.label) + '</label><label class="switch"><input type="checkbox" name="' + f.k + '"' + (v ? ' checked' : '') + '><span></span></label></div>';
      case 'chips': var sel = Array.isArray(v) ? v : String(v || '').split(',').filter(Boolean); inp = '<div class="flex flex-wrap" data-chips="' + f.k + '">' + (f.options || []).map(function (o) { return '<span class="chip' + (sel.indexOf(o) >= 0 ? ' on' : '') + '" data-v="' + U.esc(o) + '">' + U.esc(App.t(o)) + '</span>'; }).join('') + '</div>'; break;
      case 'tags': inp = '<input id="' + id + '" name="' + f.k + '" value="' + U.esc(Array.isArray(v) ? v.join('، ') : v) + '" placeholder="' + App.t('افصل بفاصلة') + '">'; break;
      case 'phone': inp = '<div class="flex"><select name="' + f.k + '_cc" style="width:96px" aria-label="cc">' + ['+20', '+966', '+971', '+962', '+965'].map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select><input id="' + id + '" name="' + f.k + '" value="' + U.esc(v) + '" inputmode="tel" dir="ltr"></div>'; break;
      default: inp = '<input id="' + id + '" name="' + f.k + '" type="' + (f.type || 'text') + '" value="' + U.esc(v) + '"' + (f.step ? ' step="' + f.step + '"' : '') + (f.min != null ? ' min="' + f.min + '"' : '') + ' placeholder="' + U.esc(App.t(f.ph || '')) + '">';
    }
    return '<div class="field ' + (f.full || f.type === 'textarea' || f.type === 'chips' ? 'full' : '') + '" data-f="' + f.k + '">' + lab + inp + (f.help ? '<span class="help">' + App.t(f.help) + '</span>' : '') + '<span class="error hidden"></span></div>';
  }
  function validate(root, f, val) {
    var msg = '';
    if (f.req && (val === '' || val == null || (Array.isArray(val) && !val.length))) msg = 'هذا الحقل مطلوب';
    else if (val && f.type === 'email' && !/^\S+@\S+\.\S+$/.test(val)) msg = 'بريد إلكتروني غير صالح';
    else if (val && f.type === 'phone' && !/^0?1[0125]\d{8}$|^\d{7,12}$/.test(val)) msg = 'رقم موبايل غير صالح';
    else if (val && f.pattern && !new RegExp(f.pattern).test(val)) msg = f.patternMsg || 'قيمة غير صالحة';
    else if (f.validate) msg = f.validate(val) || '';
    var w = root.querySelector('[data-f="' + f.k + '"]');
    if (w) { w.classList.toggle('err', !!msg); var e = w.querySelector('.error'); if (e) { e.innerHTML = msg ? U.icon('alert', 'ic-sm') + ' ' + App.t(msg) : ''; e.classList.toggle('hidden', !msg); } }
    return !msg;
  }
  function readOne(root, f) {
    if (f.type === 'chips') return U.$$('[data-chips="' + f.k + '"] .chip.on', root).map(function (c) { return c.dataset.v; });
    var el = root.querySelector('[name="' + f.k + '"]'); if (!el) return undefined;
    if (f.type === 'switch') return el.checked;
    if (f.type === 'number') return el.value === '' ? '' : +el.value;
    if (f.type === 'tags') return el.value.split(/[,،]/).map(function (s) { return s.trim(); }).filter(Boolean);
    return el.value.trim();
  }
  App.form = {
    html: function (fields, values) { values = values || {}; return '<div class="form-grid">' + fields.map(function (f) { return f.section ? '<h3 class="full mt1">' + App.t(f.section) + '</h3>' : field(f, values[f.k]); }).join('') + '</div>'; },
    bind: function (root, fields) {
      root.addEventListener('click', function (e) { var c = e.target.closest('.chip'); if (c && c.parentElement.dataset.chips) c.classList.toggle('on'); });
      root.addEventListener('input', function (e) { var t = e.target; if (t.tagName === 'TEXTAREA') { var c = t.parentElement.querySelector('[data-count]'); if (c) c.textContent = t.value.length + '/' + t.maxLength; } var w = t.closest('[data-f]'); if (w && w.classList.contains('err')) { var f = fields.find(function (x) { return x.k === w.dataset.f; }); if (f) validate(root, f, readOne(root, f)); } });
      root.addEventListener('focusout', function (e) { var w = e.target.closest && e.target.closest('[data-f]'); if (!w) return; var f = fields.find(function (x) { return x.k === w.dataset.f; }); if (f) validate(root, f, readOne(root, f)); });
    },
    read: function (root, fields, noValidate) { var o = {}, ok = true; fields.forEach(function (f) { if (f.section) return; var v = readOne(root, f); if (v === undefined) return; o[f.k] = v; if (!noValidate && !validate(root, f, v)) ok = false; }); return ok ? o : null; },
    // Quick modal form: App.form.modal({title, fields, values, onSave(data) → false to keep open})
    modal: function (o) {
      var m = App.modal.open({ title: o.title, size: o.size || '', drawer: o.drawer, body: (o.top || '') + App.form.html(o.fields, o.values), actions: [{ label: 'إلغاء' }, { label: o.saveLabel || 'حفظ', cls: 'btn-primary', fn: function (api) { var d = App.form.read(api.body, o.fields); if (!d) { App.toast(App.t('راجع الحقول المطلوبة'), 'error'); return false; } return o.onSave(d, api); } }] });
      App.form.bind(m.body, o.fields); if (o.onOpen) o.onOpen(m); return m;
    }
  };
  App.autocomplete = function (input, source, onPick) {
    var wrap = input.parentElement; wrap.classList.add('ac'); var list = document.createElement('div'); list.className = 'ac-list hidden'; wrap.appendChild(list); var items = [], idx = 0;
    function show() { items = (source(input.value) || []).slice(0, 12); idx = 0; list.innerHTML = items.map(function (it, i) { return '<div data-i="' + i + '"' + (i === 0 ? ' class="on"' : '') + '>' + U.esc(it.label) + (it.sub ? ' <span class="muted xs">' + U.esc(it.sub) + '</span>' : '') + '</div>'; }).join(''); list.classList.toggle('hidden', !items.length); }
    input.addEventListener('input', show); input.addEventListener('focus', show);
    input.addEventListener('keydown', function (e) { if (list.classList.contains('hidden')) return; var n = items.length; if (e.key === 'ArrowDown') idx = (idx + 1) % n; else if (e.key === 'ArrowUp') idx = (idx - 1 + n) % n; else if (e.key === 'Enter') { e.preventDefault(); pick(idx); return; } else return; e.preventDefault(); U.$$('div', list).forEach(function (d, i) { d.classList.toggle('on', i === idx); }); });
    list.addEventListener('mousedown', function (e) { var d = e.target.closest('[data-i]'); if (d) { e.preventDefault(); pick(+d.dataset.i); } });
    input.addEventListener('blur', function () { setTimeout(function () { list.classList.add('hidden'); }, 150); });
    function pick(i) { var it = items[i]; if (!it) return; list.classList.add('hidden'); onPick(it); }
  };
})(window.App);
