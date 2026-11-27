/* App state: clinic settings and per-user preferences */
(function (App) {
  var defaults = { name: 'عيادة الشفاء التخصصية', logo: '', address: 'القاهرة - مدينة نصر - شارع عباس العقاد 25', phone: '0225551234', email: 'info@alshifa.clinic', currency: 'ج.م', taxRate: 14, invoicePrefix: 'INV-', invoiceNext: 1081, rxFooter: 'مع تمنياتنا بالشفاء العاجل', printHeader: 'رعاية طبية بمعايير عالمية', workStart: '09:00', workEnd: '21:00', branches: ['الفرع الرئيسي', 'فرع المعادي'], rooms: ['غرفة 1', 'غرفة 2', 'غرفة 3', 'غرفة 4'], sessionMinutes: 30, waTemplate: 'مرحبًا {name}، نذكّرك بموعدك في {clinic} يوم {date} الساعة {time} مع {doctor}. للتأكيد ردّ بـ 1.', smsTemplate: '{clinic}: موعدك {date} {time}', cancelReasons: ['ظرف طارئ', 'تحسن الحالة', 'تعارض مواعيد', 'السعر', 'أخرى'] };
  App.store = {
    settings: function () { return Object.assign({}, defaults, App.db.getObj('settings', {})); },
    setSettings: function (patch) { App.db.setObj('settings', Object.assign(App.store.settings(), patch)); App.db.log('update', 'settings', Object.keys(patch).join(',')); App.events.emit('settings'); },
    prefs: function () { var u = App.auth.user(); var all = App.db.getObj('prefs', {}); return Object.assign({ theme: 'light', accent: 'teal', lang: 'ar', mini: false }, all[u ? u.id : 'guest'] || {}); },
    setPrefs: function (p) { var u = App.auth.user(); var all = App.db.getObj('prefs', {}); var k = u ? u.id : 'guest'; var langChanged = p.lang && p.lang !== App.store.prefs().lang; all[k] = Object.assign(App.store.prefs(), p); App.db.setObj('prefs', all); App.store.applyPrefs(); if (langChanged) App.events.emit('lang'); App.events.emit('prefs'); },
    applyPrefs: function () { var p = App.store.prefs(); var h = document.documentElement; h.setAttribute('data-theme', p.theme); if (p.accent === 'teal') h.removeAttribute('data-accent'); else h.setAttribute('data-accent', p.accent); App.i18n.set(p.lang, true); },
    nextInvoiceNo: function () { var s = App.store.settings(); var n = +s.invoiceNext || 1; App.db.setObj('settings', Object.assign(s, { invoiceNext: n + 1 })); return s.invoicePrefix + n; }
  };
})(window.App);
