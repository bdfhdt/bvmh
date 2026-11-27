/* Shared helpers */
window.App = window.App || {};
(function (App) {
  var U = {};
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.uid = function (p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  U.pad = function (n) { return String(n).padStart(2, '0'); };
  U.ymd = function (d) { d = new Date(d); return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()); };
  U.today = function () { return U.ymd(new Date()); };
  U.addDays = function (d, n) { var x = new Date(d + (String(d).length === 10 ? 'T12:00:00' : '')); x.setDate(x.getDate() + n); return U.ymd(x); };
  U.nowTime = function () { var d = new Date(); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };
  U.toMin = function (t) { var p = (t || '00:00').split(':'); return +p[0] * 60 + +p[1]; };
  U.fromMin = function (m) { return U.pad(Math.floor(m / 60)) + ':' + U.pad(m % 60); };
  U.locale = function () { return App.i18n && App.i18n.lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn'; };
  U.num = function (n, d) { return (+n || 0).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 2 : d }); };
  U.money = function (n) { var s = App.store ? App.store.settings() : {}; return U.num(n, 2) + ' ' + (s.currency || ''); };
  U.date = function (d) { if (!d) return '—'; var x = new Date(String(d).length === 10 ? d + 'T12:00:00' : d); return isNaN(x) ? d : x.toLocaleDateString(U.locale(), { year: 'numeric', month: 'short', day: 'numeric' }); };
  U.dt = function (d) { if (!d) return '—'; return new Date(d).toLocaleString(U.locale(), { dateStyle: 'medium', timeStyle: 'short' }); };
  U.age = function (dob) { if (!dob) return ''; var b = new Date(dob), n = new Date(); var a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; };
  U.icon = function (n, cls) { return '<svg class="ic ' + (cls || '') + '" aria-hidden="true"><use href="#' + n + '"/></svg>'; };
  U.initials = function (name) { return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join(''); };
  U.avatar = function (name, img, cls) { return '<span class="avatar ' + (cls || '') + '">' + (img ? '<img src="' + img + '" alt="">' : U.esc(U.initials(name))) + '</span>'; };
  U.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms || 250); }; };
  U.download = function (name, content, type) { var b = new Blob([content], { type: type || 'text/plain;charset=utf-8' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  U.toCSV = function (rows, cols) {
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\ufeff' + cols.map(function (c) { return q(c.label); }).join(',') + '\n' + rows.map(function (r) { return cols.map(function (c) { return q(c.csv ? c.csv(r) : r[c.k]); }).join(','); }).join('\n');
  };
  U.parseCSV = function (text) {
    var rows = [], row = [], cur = '', q = false; text = text.replace(/^\ufeff/, '');
    for (var i = 0; i < text.length; i++) { var c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c; }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    var head = rows.shift() || []; return rows.filter(function (r) { return r.join('').trim(); }).map(function (r) { var o = {}; head.forEach(function (h, j) { o[h.trim()] = r[j]; }); return o; });
  };
  U.sum = function (arr, fn) { return arr.reduce(function (s, x) { return s + (+(fn ? fn(x) : x) || 0); }, 0); };
  U.groupBy = function (arr, fn) { return arr.reduce(function (m, x) { var k = fn(x); (m[k] = m[k] || []).push(x); return m; }, {}); };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  U.rand = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  U.fileToDataURL = function (file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(file); }); };
  U.hash = function (s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); };
  U.statusLabel = { booked: 'محجوز', confirmed: 'مؤكد', arrived: 'وصل', inside: 'بالداخل', done: 'انتهى', cancelled: 'ملغي', noshow: 'لم يحضر' };
  U.stBadge = function (s) { return '<span class="badge st-' + s + '" style="background:color-mix(in srgb,var(--st-' + s + ') 14%,transparent)">' + App.t(U.statusLabel[s] || s) + '</span>'; };
  U.badge = function (txt, cls) { return '<span class="badge ' + (cls || '') + '">' + U.esc(App.t(txt)) + '</span>'; };
  // Simple verification matrix (visual code derived from a hash; not a standards QR)
  U.qr = function (text, size) { size = size || 84; var n = 21, c = size / n, h = U.hash(text), out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><rect width="100%" height="100%" fill="#fff"/>';
    function finder(x, y) { out += '<rect x="' + x * c + '" y="' + y * c + '" width="' + 7 * c + '" height="' + 7 * c + '" fill="#000"/><rect x="' + (x + 1) * c + '" y="' + (y + 1) * c + '" width="' + 5 * c + '" height="' + 5 * c + '" fill="#fff"/><rect x="' + (x + 2) * c + '" y="' + (y + 2) * c + '" width="' + 3 * c + '" height="' + 3 * c + '" fill="#000"/>'; }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue; h = (h * 1103515245 + 12345) & 0x7fffffff; if (h % 2) out += '<rect x="' + x * c + '" y="' + y * c + '" width="' + c + '" height="' + c + '" fill="#000"/>'; }
    finder(0, 0); finder(14, 0); finder(0, 14); return out + '</svg>'; };
  App.U = U;
})(window.App);
