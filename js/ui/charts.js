/* Hand-drawn SVG charts: line/area, bar, donut, sparkline */
(function (App) {
  var U = App.U, COLORS = ['var(--primary)', '#3B82F6', '#F59E0B', '#8B5CF6', '#16A34A', '#DC2626', '#0284C7', '#EC4899'];
  function tip(svg) { return svg; }
  App.charts = {
    COLORS: COLORS,
    line: function (o) { // {labels, series:[{name,data,color}], h, area, refLo, refHi}
      var W = 640, H = o.h || 220, P = 34, all = []; o.series.forEach(function (s) { all = all.concat(s.data.filter(function (v) { return v != null; })); });
      var max = Math.max.apply(null, all.concat([o.refHi || 0, 1])), min = o.min != null ? o.min : Math.min.apply(null, all.concat([o.refLo != null ? o.refLo : Infinity, 0]));
      if (max === min) max = min + 1; var n = o.labels.length, x = function (i) { return P + (n < 2 ? 0 : i * (W - P * 1.5) / (n - 1)); }, y = function (v) { return H - 24 - (v - min) / (max - min) * (H - 40); };
      var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img">';
      for (var i = 0; i <= 4; i++) { var v = min + (max - min) * i / 4; g += '<line x1="' + P + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--border)"/><text x="' + (P - 4) + '" y="' + (y(v) + 4) + '" font-size="10" fill="var(--muted)" text-anchor="end">' + U.num(v, 0) + '</text>'; }
      if (o.refLo != null && o.refHi != null) g += '<rect x="' + P + '" width="' + (W - P) + '" y="' + y(o.refHi) + '" height="' + (y(o.refLo) - y(o.refHi)) + '" fill="var(--success)" opacity=".08"/>';
      var step = Math.ceil(n / 8); o.labels.forEach(function (l, i) { if (i % step === 0) g += '<text x="' + x(i) + '" y="' + (H - 6) + '" font-size="10" fill="var(--muted)" text-anchor="middle">' + U.esc(l) + '</text>'; });
      o.series.forEach(function (s, si) { var c = s.color || COLORS[si], pts = s.data.map(function (v, i) { return v == null ? null : [x(i), y(v)]; }).filter(Boolean);
        if (!pts.length) return; var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
        if (o.area) g += '<path d="' + d + ' L' + pts[pts.length - 1][0] + ' ' + (H - 24) + ' L' + pts[0][0] + ' ' + (H - 24) + 'Z" fill="' + c + '" opacity=".12"/>';
        g += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="2.5" stroke-linejoin="round"/>';
        pts.forEach(function (p, i) { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="' + c + '"><title>' + U.esc(s.name + ': ' + U.num(s.data.filter(function (v) { return v != null; })[i])) + '</title></circle>'; }); });
      if (o.series.length > 1) g += o.series.map(function (s, si) { return '<g transform="translate(' + (P + si * 110) + ',8)"><rect width="10" height="10" rx="2" fill="' + (s.color || COLORS[si]) + '"/><text x="14" y="9" font-size="11" fill="var(--text-2)">' + U.esc(s.name) + '</text></g>'; }).join('');
      return tip(g + '</svg>');
    },
    bar: function (o) { // {labels, data, h, color, horizontal}
      var W = 640, H = o.h || 220, P = 34, max = Math.max.apply(null, o.data.concat([1])), n = o.data.length, bw = (W - P) / n;
      var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img">';
      o.data.forEach(function (v, i) { var h = v / max * (H - 44), xx = P + i * bw + bw * .15; g += '<rect x="' + xx + '" y="' + (H - 24 - h) + '" width="' + bw * .7 + '" height="' + h + '" rx="4" fill="' + (o.colors ? o.colors[i % o.colors.length] : (o.color || 'var(--primary)')) + '"><title>' + U.esc(o.labels[i] + ': ' + U.num(v)) + '</title></rect><text x="' + (xx + bw * .35) + '" y="' + (H - 28 - h) + '" font-size="10" text-anchor="middle" fill="var(--text-2)">' + U.num(v, 0) + '</text><text x="' + (xx + bw * .35) + '" y="' + (H - 8) + '" font-size="10" text-anchor="middle" fill="var(--muted)">' + U.esc(String(o.labels[i]).slice(0, 12)) + '</text>'; });
      return g + '</svg>';
    },
    donut: function (o) { // {labels, data}
      var tot = U.sum(o.data) || 1, a = -Math.PI / 2, R = 70, r = 44, cx = 90, cy = 90, g = '<div class="flex" style="gap:16px;flex-wrap:wrap"><svg viewBox="0 0 180 180" width="160" role="img">';
      o.data.forEach(function (v, i) { var b = a + v / tot * Math.PI * 2; if (v / tot > .9999) b -= .0001; var large = b - a > Math.PI ? 1 : 0, p = function (ang, rad) { return (cx + rad * Math.cos(ang)).toFixed(2) + ' ' + (cy + rad * Math.sin(ang)).toFixed(2); };
        g += '<path d="M' + p(a, R) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + p(b, R) + ' L' + p(b, r) + ' A' + r + ' ' + r + ' 0 ' + large + ' 0 ' + p(a, r) + 'Z" fill="' + COLORS[i % COLORS.length] + '"><title>' + U.esc(o.labels[i] + ': ' + U.num(v)) + '</title></path>'; a = b; });
      g += '<text x="90" y="88" text-anchor="middle" font-size="20" font-weight="700" fill="var(--text)">' + U.num(tot, 0) + '</text><text x="90" y="106" text-anchor="middle" font-size="10" fill="var(--muted)">' + App.t('الإجمالي') + '</text></svg><div class="grow small">';
      o.labels.forEach(function (l, i) { g += '<div class="flex" style="margin-bottom:4px"><i style="width:10px;height:10px;border-radius:3px;background:' + COLORS[i % COLORS.length] + '"></i><span class="grow">' + U.esc(App.t(l)) + '</span><b class="num">' + Math.round(o.data[i] / tot * 100) + '%</b></div>'; });
      return g + '</div></div>';
    },
    spark: function (data, color) { var W = 90, H = 28, max = Math.max.apply(null, data.concat([1])), min = Math.min.apply(null, data.concat([0])); if (max === min) max++; var d = data.map(function (v, i) { return (i ? 'L' : 'M') + (i * W / Math.max(1, data.length - 1)).toFixed(1) + ' ' + (H - 2 - (v - min) / (max - min) * (H - 4)).toFixed(1); }).join(' '); return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><path d="' + d + '" fill="none" stroke="' + (color || 'var(--primary)') + '" stroke-width="2"/></svg>'; }
  };
})(window.App);
