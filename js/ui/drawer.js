/* Side drawer for long forms */
(function (App) {
  App.drawer = function (o) { o.drawer = true; return App.modal.open(o); };
})(window.App);
