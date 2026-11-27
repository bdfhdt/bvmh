/* i18n: Arabic text is the key; English dictionary in lang/en.js (window.LANG_EN). Live RTL/LTR switch. */
(function (App) {
  var I = { lang: 'ar' };
  I.t = function (s) { if (I.lang === 'ar' || s == null) return s; var d = window.LANG_EN || {}; return d[s] || s; };
  I.set = function (lang, silent) { I.lang = lang; var h = document.documentElement; h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr'; if (!silent) App.events.emit('lang'); };
  App.i18n = I; App.t = I.t;
})(window.App);
