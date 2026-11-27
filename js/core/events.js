/* Pub/Sub event bus */
(function (App) {
  var map = {};
  App.events = {
    on: function (ev, fn) { (map[ev] = map[ev] || []).push(fn); return function () { map[ev] = (map[ev] || []).filter(function (f) { return f !== fn; }); }; },
    emit: function (ev, data) { (map[ev] || []).slice().forEach(function (fn) { try { fn(data); } catch (e) { console.error(e); } }); }
  };
})(window.App);
