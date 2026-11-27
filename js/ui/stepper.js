/* Multi-step wizard */
(function (App) {
  App.stepper = function (el, steps, onFinish) {
    var i = 0;
    el.innerHTML = '<div class="stepper">' + steps.map(function (s, n) { return '<div class="step" data-n="' + n + '"><b>' + (n + 1) + '</b><span class="hide-m">' + App.t(s.label) + '</span></div>'; }).join('') + '</div>' + steps.map(function (s, n) { return '<div class="st-pane" data-p="' + n + '">' + s.html + '</div>'; }).join('') + '<div class="flex between mt3"><button class="btn btn-secondary" data-prev>' + App.t('السابق') + '</button><button class="btn btn-primary" data-next></button></div>';
    function render() { App.U.$$('.step', el).forEach(function (s, n) { s.classList.toggle('on', n === i); s.classList.toggle('done', n < i); }); App.U.$$('.st-pane', el).forEach(function (p, n) { p.classList.toggle('hidden', n !== i); }); el.querySelector('[data-prev]').style.visibility = i ? 'visible' : 'hidden'; el.querySelector('[data-next]').textContent = App.t(i === steps.length - 1 ? 'حفظ' : 'التالي'); }
    el.querySelector('[data-prev]').onclick = function () { i--; render(); };
    el.querySelector('[data-next]').onclick = function () { var s = steps[i]; if (s.validate && !s.validate(el.querySelector('[data-p="' + i + '"]'))) return; if (i === steps.length - 1) onFinish(); else { i++; render(); } };
    render();
  };
})(window.App);
