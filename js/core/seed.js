/* Calculations shared by modules + realistic Arabic seed data generator */
(function (App) {
  var U = App.U;
  // ---- Finance calculations
  App.calc = {
    invoice: function (inv) {
      var sub = U.sum(inv.items || [], function (i) { return i.qty * i.price; });
      var disc = Math.min(sub, +inv.discount || 0), taxable = sub - disc, tax = taxable * (+inv.taxRate || 0) / 100, total = taxable + tax;
      var ins = inv.payer === 'insurance' ? total * (+inv.coverage || 0) / 100 : 0;
      var paid = U.sum(inv.payments || [], function (p) { return p.amount; });
      var credit = U.sum(App.db.all('creditNotes').filter(function (c) { return c.invoiceId === inv.id; }), function (c) { return c.amount; });
      var patientShare = total - ins, due = Math.max(0, +(patientShare - paid - credit).toFixed(2));
      var overdueInst = (inv.installments || []).some(function (x) { return !x.paid && x.due < U.today(); });
      var status = inv.status === 'cancelled' ? 'cancelled' : due <= 0.009 ? 'paid' : paid > 0 ? (overdueInst ? 'overdue' : 'partial') : (overdueInst || U.addDays(inv.date, 30) < U.today() ? 'overdue' : 'unpaid');
      return { sub: sub, disc: disc, tax: tax, total: total, ins: ins, patientShare: patientShare, paid: paid, credit: credit, due: due, status: status };
    },
    statusBadge: function (s) { var m = { paid: ['مدفوعة', 'b-success'], partial: ['مدفوعة جزئيًا', 'b-warning'], unpaid: ['غير مدفوعة', 'b-info'], overdue: ['متأخرة', 'b-danger'], cancelled: ['ملغاة', ''] }[s] || [s, '']; return U.badge(m[0], m[1]); },
    patientBalance: function (pid) { var p = App.db.get('patients', pid); var ids = [pid]; if (p && p.familyId) ids = App.db.all('patients').filter(function (x) { return x.familyId === p.familyId; }).map(function (x) { return x.id; }); return U.sum(App.db.all('invoices').filter(function (i) { return i.patientId === pid && i.status !== 'cancelled'; }), function (i) { return App.calc.invoice(i).due; }); },
    familyBalance: function (fid) { return U.sum(App.db.all('invoices').filter(function (i) { var p = App.db.get('patients', i.patientId); return p && p.familyId === fid && i.status !== 'cancelled'; }), function (i) { return App.calc.invoice(i).due; }); },
    itemQty: function (it) { return U.sum(it.batches || [], function (b) { return b.qty; }); },
    bmi: function (w, h) { if (!w || !h) return ''; return +(w / Math.pow(h / 100, 2)).toFixed(1); },
    vitalFlags: function (v) { var f = {}; if (!v) return f; var sb = +(String(v.bp || '').split('/')[0]), db = +(String(v.bp || '').split('/')[1]); if (sb >= 140 || db >= 90 || (sb && sb < 90)) f.bp = 1; if (v.pulse && (v.pulse > 100 || v.pulse < 55)) f.pulse = 1; if (v.temp && (v.temp >= 37.8 || v.temp < 35.5)) f.temp = 1; if (v.spo2 && v.spo2 < 94) f.spo2 = 1; var b = App.calc.bmi(v.weight, v.height); if (b && (b >= 30 || b < 18.5)) f.bmi = 1; return f; },
    // Consume stock FEFO (earliest expiry first)
    consume: function (itemId, qty, reason, ref) {
      var it = App.db.get('items', itemId); if (!it) return; var left = qty, batches = (it.batches || []).slice().sort(function (a, b) { return a.exp < b.exp ? -1 : 1; }).map(function (b) { b = Object.assign({}, b); var take = Math.min(b.qty, left); b.qty -= take; left -= take; return b; }).filter(function (b) { return b.qty > 0; });
      App.db.update('items', itemId, { batches: batches });
      App.db.insert('movements', { itemId: itemId, type: 'out', qty: qty, reason: reason || 'صرف', ref: ref || '', date: U.today(), user: (App.auth.user() || {}).name || 'system' });
    }
  };
  // ---- Seed data
  var M = ['أحمد', 'محمد', 'محمود', 'مصطفى', 'عمر', 'يوسف', 'خالد', 'إبراهيم', 'حسن', 'علي', 'كريم', 'طارق', 'سامح', 'وليد', 'هشام', 'ياسر', 'عمرو', 'شريف', 'مازن', 'أدهم'];
  var F = ['فاطمة', 'مريم', 'نورا', 'سارة', 'هبة', 'منى', 'دينا', 'ريم', 'ياسمين', 'آية', 'إسراء', 'سلمى', 'ندى', 'رنا', 'شيماء', 'هند', 'ليلى', 'جنى', 'ملك', 'رحمة'];
  var L = ['عبد الرحمن', 'السيد', 'الشريف', 'حسين', 'فوزي', 'عبد الله', 'منصور', 'سليمان', 'رمضان', 'النجار', 'الشافعي', 'عثمان', 'زكي', 'جمال', 'عادل', 'فهمي', 'سالم', 'القاضي', 'بدوي', 'المصري'];
  var AREAS = ['مدينة نصر', 'مصر الجديدة', 'المعادي', 'الدقي', 'المهندسين', 'شبرا', 'حلوان', 'التجمع الخامس', 'الزمالك', 'العباسية'];
  function phone() { return '01' + U.pick(['0', '1', '2', '5']) + String(U.rand(10000000, 99999999)); }
  function dob(minA, maxA) { var y = new Date().getFullYear() - U.rand(minA, maxA); return y + '-' + U.pad(U.rand(1, 12)) + '-' + U.pad(U.rand(1, 28)); }
  App.seed = function () {
    var db = App.db, T = U.today();
    db.silent(function () {
      db.collections.forEach(function (c) { db.save(c, []); });
      db.setObj('perms', null);
      // Doctors
      var DOCS = [['د. أحمد عبد الرحمن', 'باطنة', '#0E7C86'], ['د. منى الشريف', 'أطفال', '#8B5CF6'], ['د. خالد منصور', 'أسنان', '#F59E0B'], ['د. سارة فهمي', 'جلدية', '#EC4899'], ['د. طارق سالم', 'عظام', '#3B82F6'], ['د. هبة القاضي', 'نساء وتوليد', '#16A34A']];
      var doctors = DOCS.map(function (d, i) { return db.insert('doctors', { id: 'doc' + (i + 1), name: d[0], specialty: d[1], color: d[2], phone: phone(), room: 'غرفة ' + (i % 4 + 1), days: [0, 1, 2, 3, 4, 6].filter(function (x, j) { return (i + j) % 7 !== 6; }), start: i % 2 ? '12:00' : '09:00', end: i % 2 ? '20:00' : '17:00', breakStart: i % 2 ? '16:00' : '13:00', breakEnd: i % 2 ? '16:30' : '13:30', slot: [15, 20, 30, 20, 30, 30][i], leaves: i === 4 ? [{ from: U.addDays(T, 20), to: U.addDays(T, 24), reason: 'إجازة سنوية' }] : [], commissionType: ['percent', 'percent', 'service', 'fixed', 'percent', 'percent'][i], commissionValue: [30, 35, 40, 100, 30, 35][i], fee: [300, 300, 400, 350, 400, 450][i] }); });
      // Staff (employees) incl. doctors as employees too for HR
      var STAFF = [['م. ياسر جمال', 'مدير العيادة', 'admin', 18000], ['نورا السيد', 'موظفة استقبال', 'reception', 7000], ['ريم عادل', 'موظفة استقبال', 'reception', 6800], ['إسراء حسين', 'ممرضة', 'nurse', 7500], ['شيماء زكي', 'ممرضة', 'nurse', 7200], ['هشام عثمان', 'محاسب', 'accountant', 9500], ['وليد بدوي', 'صيدلي/أمين مخزن', 'pharmacy', 8500], ['سامح رمضان', 'عامل خدمات', 'reception', 4500]];
      var emps = STAFF.map(function (s, i) { return db.insert('employees', { id: 'emp' + (i + 1), name: s[0], position: s[1], role: s[2], phone: phone(), hireDate: U.addDays(T, -U.rand(200, 1500)), salary: s[3], allowances: Math.round(s[3] * .1), insurance: Math.round(s[3] * .11), shift: i % 2 ? 'مسائي 13:00-21:00' : 'صباحي 09:00-17:00', active: true }); });
      doctors.forEach(function (d, i) { db.insert('employees', { id: 'empd' + (i + 1), name: d.name, position: 'طبيب ' + d.specialty, role: 'doctor', doctorId: d.id, phone: d.phone, hireDate: U.addDays(T, -U.rand(300, 2000)), salary: 15000, allowances: 2000, insurance: 1650, shift: d.start + '-' + d.end, active: true }); });
      // Users
      [['admin', 'م. ياسر جمال', 'admin', 'emp1'], ['doctor', 'د. أحمد عبد الرحمن', 'doctor', 'empd1', 'doc1'], ['doctor2', 'د. منى الشريف', 'doctor', 'empd2', 'doc2'], ['reception', 'نورا السيد', 'reception', 'emp2'], ['nurse', 'إسراء حسين', 'nurse', 'emp4'], ['accountant', 'هشام عثمان', 'accountant', 'emp6'], ['pharmacy', 'وليد بدوي', 'pharmacy', 'emp7']].forEach(function (u, i) { db.insert('users', { id: 'usr' + (i + 1), username: u[0], password: '123456', name: u[1], role: u[2], employeeId: u[3], doctorId: u[4] || '', email: u[0] + '@alshifa.clinic', active: true, avatar: '' }); });
      // Insurers
      var insurers = [['مصر للتأمين الطبي', 80, 20000], ['أليانز للرعاية', 70, 15000], ['ميدنت', 90, 30000], ['جلوب ميد', 75, 25000]].map(function (x, i) { return db.insert('insurers', { id: 'ins' + (i + 1), name: x[0], coverage: x[1], cap: x[2], contractNo: 'CN-' + (2400 + i), contractEnd: U.addDays(T, 120 + i * 60), phone: '02' + U.rand(20000000, 29999999), active: true }); });
      // Items (first 11 are consumables referenced by services BOM)
      var ITEMS = [['قفازات طبية (علبة صغيرة)', 'مستهلكات', 'زوج'], ['شاش معقم', 'مستهلكات', 'قطعة'], ['مخدر موضعي', 'أسنان', 'أمبول'], ['أنابيب سحب دم', 'مختبر', 'أنبوبة'], ['خيط جراحي', 'مستهلكات', 'قطعة'], ['جل سونار', 'أشعة', 'عبوة'], ['أقطاب ECG', 'مستهلكات', 'قطعة'], ['ضمادات لاصقة', 'مستهلكات', 'قطعة'], ['محلول ملحي 100مل', 'محاليل', 'عبوة'], ['سرنجة 5مل', 'مستهلكات', 'قطعة'], ['محلول تبخيرة', 'محاليل', 'أمبول'], ['كمامات طبية', 'مستهلكات', 'قطعة'], ['مطهر كحولي 500مل', 'مطهرات', 'زجاجة'], ['بيتادين', 'مطهرات', 'زجاجة'], ['قطن طبي', 'مستهلكات', 'لفة'], ['كانيولا', 'مستهلكات', 'قطعة'], ['جهاز محلول', 'مستهلكات', 'قطعة'], ['شرائط سكر', 'مختبر', 'شريط'], ['ورق ECG', 'مستهلكات', 'رول'], ['خافض لسان', 'مستهلكات', 'قطعة']];
      window.SEED_DRUGS.slice(0, 20).forEach(function (d) { ITEMS.push([d[1] + ' ' + d[3], 'أدوية', 'علبة', d[0]]); });
      var items = ITEMS.map(function (x, i) { var cost = x[1] === 'أدوية' ? U.rand(20, 140) : U.rand(2, 60); var nb = U.rand(1, 2), batches = []; for (var b = 0; b < nb; b++) batches.push({ no: 'B' + U.rand(1000, 9999), qty: i % 9 === 3 ? U.rand(1, 6) : U.rand(15, 200), exp: U.addDays(T, i % 7 === 2 && b === 0 ? U.rand(5, 40) : U.rand(90, 700)) }); return db.insert('items', { id: 'itm' + (i + 1), name: x[0], category: x[1], unit: x[2], drugId: x[3] || '', barcode: '622' + String(1000000000 + i * 7919).slice(0, 10), min: x[1] === 'أدوية' ? 10 : 20, cost: cost, price: Math.round(cost * 1.35), batches: batches }); });
      items.forEach(function (it) { it.batches.forEach(function (b) { db.insert('movements', { itemId: it.id, type: 'in', qty: b.qty, reason: 'رصيد افتتاحي', ref: b.no, date: U.addDays(T, -30), user: 'system' }); }); });
      // Services
      var services = window.SEED_SERVICES.map(function (s) { return db.insert('services', { id: s[0], name: s[1], category: s[2], price: s[3], insPrice: s[4], bom: s[5].map(function (b) { return { itemId: items[b[0]].id, qty: b[1] }; }), duration: 20, active: true }); });
      // Patients
      var pts = [];
      for (var i = 0; i < 60; i++) {
        var g = i % 2 ? 'female' : 'male', first = U.pick(g === 'male' ? M : F), age = i < 8 ? [2, 14] : [18, 78], last = U.pick(L) + ' ' + U.pick(L);
        var name = first + ' ' + last, ch = [], al = [];
        if (i % 5 === 0) ch.push('سكري'); if (i % 4 === 1) ch.push('ضغط'); if (i % 11 === 3) ch.push('ربو'); if (i % 13 === 5) ch.push('قصور الغدة الدرقية');
        if (i % 6 === 2) al.push('البنسلين'); if (i % 9 === 4) al.push('الأسبرين'); if (i % 14 === 7) al.push('المكسرات');
        var tags = []; if (i % 10 === 0) tags.push('VIP'); if (ch.length) tags.push('مزمن'); if (i % 3 === 0) tags.push('تأمين');
        pts.push(db.insert('patients', { id: 'pat' + (i + 1), code: 'P-' + (1001 + i), name: name, gender: g, dob: dob(age[0], age[1]), phone: phone(), nid: (age[0] < 18 ? '3' : '2') + String(U.rand(1e12, 9.99e12)).slice(0, 13), blood: U.pick(['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+']), address: 'القاهرة - ' + U.pick(AREAS), email: '', insurerId: i % 3 === 0 ? insurers[i % 4].id : '', policyNo: i % 3 === 0 ? 'POL-' + U.rand(10000, 99999) : '', allergies: al, chronic: ch, surgeries: i % 7 === 0 ? ['استئصال الزائدة الدودية (2015)'] : [], familyHistory: i % 4 === 0 ? 'سكري (الأب)، ضغط (الأم)' : '', currentMeds: ch.indexOf('سكري') >= 0 ? ['ميتفورمين 850mg'] : ch.indexOf('ضغط') >= 0 ? ['أملوديبين 5mg'] : [], smoking: i % 6 === 1 ? 'مدخن' : 'لا', alcohol: 'لا', tags: tags, notes: i % 8 === 0 ? 'يفضّل المواعيد المسائية' : '', guardianId: '', familyId: '', createdAt: new Date(Date.now() - U.rand(10, 400) * 864e5).toISOString() }));
      }
      // Families: kids linked to guardians
      for (var k = 0; k < 8; k++) { var fid = 'fam' + (k + 1), guardian = pts[20 + k]; db.update('patients', pts[k].id, { guardianId: guardian.id, familyId: fid, name: pts[k].name.split(' ')[0] + ' ' + guardian.name.split(' ').slice(1).join(' ') }); db.update('patients', guardian.id, { familyId: fid }); }
      // Duplicate candidate for merge demo
      var dup = db.get('patients', 'pat15'); db.insert('patients', Object.assign({}, dup, { id: 'pat61', code: 'P-1061', name: dup.name, phone: dup.phone, tags: [], notes: 'ملف مكرر للتجربة' }));
      pts = db.all('patients');
      // Appointments 120
      var rooms = App.store.settings().rooms, appts = [];
      for (var a = 0; a < 120; a++) {
        var off = U.rand(-12, 14); if (a < 16) off = 0; var date = U.addDays(T, off), d = doctors[a % 6], dayStart = U.toMin(d.start), slots = Math.floor((U.toMin(d.end) - dayStart) / d.slot);
        var time = U.fromMin(dayStart + ((a * 7) % slots) * d.slot), p = pts[(a * 13) % 60], svc = d.specialty === 'أسنان' ? services[10 + a % 3] : services[a % 3];
        var st = off < 0 ? (a % 10 === 0 ? 'noshow' : a % 13 === 0 ? 'cancelled' : 'done') : off > 0 ? (a % 3 ? 'confirmed' : 'booked') : ['done', 'done', 'inside', 'arrived', 'arrived', 'confirmed', 'booked', 'confirmed'][a % 8];
        if (appts.some(function (x) { return x.date === date && x.time === time && x.doctorId === d.id; })) time = U.fromMin(U.toMin(time) + d.slot);
        appts.push(db.insert('appointments', { id: 'apt' + (a + 1), patientId: p.id, doctorId: d.id, room: d.room, serviceId: svc.id, date: date, time: time, duration: d.slot, status: st, type: a % 9 === 0 ? 'followup' : 'new', cancelReason: st === 'cancelled' ? U.pick(App.store.settings().cancelReasons) : '', notes: '', source: U.pick(['هاتف', 'حضور', 'واتساب', 'موقع']) }));
      }
      // Visits / prescriptions / labs for done appointments
      var icd = window.SEED_ICD10, drugs = window.SEED_DRUGS;
      appts.filter(function (x) { return x.status === 'done' || x.status === 'inside'; }).forEach(function (ap, n) {
        var p = db.get('patients', ap.patientId), v = { bp: U.rand(105, 155) + '/' + U.rand(65, 98), pulse: U.rand(60, 108), temp: +(36 + Math.random() * 2.2).toFixed(1), spo2: U.rand(92, 100), weight: U.rand(55, 105), height: U.rand(155, 188) };
        if (U.age(p.dob) < 15) { v.weight = U.rand(12, 45); v.height = U.rand(90, 150); }
        var dx = [icd[(n * 3) % icd.length]];
        var visit = db.insert('visits', { id: 'vis' + (n + 1), patientId: ap.patientId, doctorId: ap.doctorId, appointmentId: ap.id, date: ap.date, status: ap.status === 'done' ? 'closed' : 'open', vitals: v, soap: { s: 'يشكو المريض من ' + dx[0][1] + ' منذ ' + U.rand(2, 10) + ' أيام', o: 'الفحص العام مستقر، ' + (v.temp > 37.7 ? 'ارتفاع بالحرارة' : 'لا توجد حرارة'), a: dx[0][1], p: 'علاج دوائي ومتابعة بعد أسبوع' }, diagnoses: dx.map(function (x) { return { code: x[0], name: x[1] }; }), procedures: [ap.serviceId], followUp: n % 3 === 0 ? U.addDays(ap.date, 7) : '' });
        if (n % 4 !== 3) { var dd = [drugs[(n * 2) % drugs.length], drugs[(n * 5 + 1) % drugs.length]]; db.insert('prescriptions', { patientId: ap.patientId, doctorId: ap.doctorId, visitId: visit.id, date: ap.date, items: dd.map(function (x) { return { drugId: x[0], name: x[1] + ' ' + x[3], dose: x[6], freq: '3 مرات يوميًا', duration: '5 أيام', notes: 'بعد الأكل' }; }), notes: 'الراحة وشرب السوائل', dispensed: n % 2 === 0 }); }
        if (n % 3 === 0) { var tests = [['صورة دم كاملة - هيموجلوبين', 'g/dL', 12, 16], ['سكر صائم', 'mg/dL', 70, 100], ['سكر تراكمي HbA1c', '%', 4, 5.7], ['كرياتينين', 'mg/dL', .6, 1.3], ['ALT', 'U/L', 7, 56]]; var t = tests[n % 5], val = +(t[2] + (Math.random() * 1.6 - .3) * (t[3] - t[2])).toFixed(1); db.insert('labs', { patientId: ap.patientId, doctorId: ap.doctorId, visitId: visit.id, date: ap.date, type: n % 6 === 0 ? 'radiology' : 'lab', test: n % 6 === 0 ? 'أشعة سينية صدر' : t[0], unit: n % 6 === 0 ? '' : t[1], low: t[2], high: t[3], result: n % 6 === 0 ? 'لا توجد علامات التهاب رئوي' : (n % 9 === 0 ? '' : val), status: n % 9 === 0 ? 'ordered' : 'resulted' }); }
      });
      // Historical vitals for charts (patient 1..5 get several visits)
      for (var q = 0; q < 5; q++) for (var r = 1; r <= 5; r++) db.insert('visits', { patientId: 'pat' + (q + 1), doctorId: 'doc1', date: U.addDays(T, -r * 30 - 15), status: 'closed', vitals: { bp: (130 + U.rand(-15, 15)) + '/' + (85 + U.rand(-10, 8)), pulse: U.rand(66, 96), temp: 36.8, spo2: U.rand(95, 99), weight: 80 + U.rand(-4, 4), height: 172 }, soap: { s: 'متابعة دورية', o: '', a: 'مستقر', p: 'استمرار العلاج' }, diagnoses: [{ code: 'I10', name: 'ارتفاع ضغط الدم الأساسي' }], procedures: ['s3'], followUp: '' });
      // Invoices 80
      var settings = App.store.settings(), no = 1001, vis = db.all('visits').filter(function (v) { return v.appointmentId; });
      for (var iv = 0; iv < 80; iv++) {
        var base = vis[iv % vis.length], p2 = db.get('patients', iv < vis.length ? base.patientId : pts[(iv * 7) % 60].id), date2 = iv < vis.length ? base.date : U.addDays(T, -U.rand(1, 40));
        var svcs = [services[iv % 3]]; if (iv % 4 === 0) svcs.push(services[3 + iv % 7]);
        var insu = p2.insurerId && iv % 2 === 0 ? db.get('insurers', p2.insurerId) : null;
        var inv = { id: 'inv' + (iv + 1), number: settings.invoicePrefix + (no++), patientId: p2.id, visitId: iv < vis.length ? base.id : '', doctorId: iv < vis.length ? base.doctorId : doctors[iv % 6].id, date: date2, items: svcs.map(function (s) { return { serviceId: s.id, name: s.name, qty: 1, price: insu ? s.insPrice : s.price }; }), discount: iv % 7 === 0 ? 50 : 0, taxRate: iv % 5 === 0 ? settings.taxRate : 0, payer: insu ? 'insurance' : 'cash', insurerId: insu ? insu.id : '', coverage: insu ? insu.coverage : 0, notes: '', payments: [], installments: [], status: 'issued' };
        var c = App.calc.invoice(inv), mode = iv % 6;
        if (mode < 3) inv.payments.push({ id: U.uid('pay'), date: date2, method: U.pick(['cash', 'card', 'transfer', 'wallet']), amount: +c.patientShare.toFixed(2) });
        else if (mode === 3) { inv.payments.push({ id: U.uid('pay'), date: date2, method: 'cash', amount: Math.round(c.patientShare * .5) }, { id: U.uid('pay'), date: date2, method: 'card', amount: Math.round(c.patientShare * .2) }); }
        else if (mode === 4) { var half = +(c.patientShare / 3).toFixed(2); inv.payments.push({ id: U.uid('pay'), date: date2, method: 'cash', amount: half }); inv.installments = [{ due: U.addDays(date2, 30), amount: half, paid: false }, { due: U.addDays(date2, 60), amount: half, paid: false }]; }
        db.insert('invoices', inv);
        if (insu) db.insert('claims', { invoiceId: inv.id, insurerId: insu.id, patientId: p2.id, amount: +c.ins.toFixed(2), date: date2, status: ['submitted', 'approved', 'rejected', 'paid'][iv % 4], notes: iv % 4 === 2 ? 'نقص في المستندات' : '' });
      }
      db.setObj('settings', Object.assign(App.db.getObj('settings', {}), { invoiceNext: no }));
      db.insert('creditNotes', { invoiceId: 'inv3', patientId: db.get('invoices', 'inv3').patientId, amount: 50, reason: 'خصم لاحق لتأخير الكشف', date: U.addDays(T, -2), number: 'CN-1001' });
      // Coupons / packages / memberships
      db.insert('coupons', { code: 'WELCOME10', type: 'percent', value: 10, expires: U.addDays(T, 60), uses: 4, maxUses: 100, active: true });
      db.insert('coupons', { code: 'FAMILY50', type: 'fixed', value: 50, expires: U.addDays(T, 30), uses: 1, maxUses: 50, active: true });
      db.insert('coupons', { code: 'RAMADAN', type: 'percent', value: 15, expires: U.addDays(T, -5), uses: 22, maxUses: 30, active: false });
      db.insert('packages', { name: 'باقة الفحص الشامل', services: ['s1', 's4', 's5', 's6', 's7'], price: 850, validDays: 30, active: true });
      db.insert('packages', { name: 'باقة 6 جلسات علاج طبيعي', services: ['s16', 's16', 's16', 's16', 's16', 's16'], price: 1200, validDays: 90, active: true });
      db.insert('packages', { name: 'باقة تنظيف + كشف أسنان', services: ['s11', 's1'], price: 550, validDays: 30, active: true });
      db.insert('memberships', { name: 'عضوية ذهبية سنوية', price: 2400, discountPct: 20, months: 12, members: ['pat1', 'pat11', 'pat21'], active: true });
      db.insert('memberships', { name: 'عضوية عائلية', price: 3600, discountPct: 15, months: 12, members: ['pat21', 'pat22'], active: true });
      // Expenses
      var EXP = [['إيجار', 25000], ['كهرباء', 3200], ['مياه', 450], ['إنترنت', 600], ['صيانة أجهزة', 1800], ['مستلزمات نظافة', 900], ['تسويق', 2500], ['ضيافة', 700]];
      for (var e = 0; e < 25; e++) { var ex = EXP[e % EXP.length]; db.insert('expenses', { category: ex[0], amount: Math.round(ex[1] * (0.85 + Math.random() * .3)), date: U.addDays(T, -U.rand(0, 60)), method: U.pick(['cash', 'transfer']), notes: '', receipt: '' }); }
      // Suppliers & POs
      var sups = [['شركة النيل للمستلزمات الطبية', '0223456789'], ['المتحدة للأدوية', '0233445566'], ['ميدي سبلاي', '0244556677'], ['الدولية لتجارة الأجهزة', '0255667788'], ['فارما بلس', '0266778899']].map(function (s, i) { return db.insert('suppliers', { name: s[0], phone: s[1], contact: U.pick(M) + ' ' + U.pick(L), email: 'sales' + (i + 1) + '@supplier.eg', balance: U.rand(0, 15000), terms: '30 يوم' }); });
      for (var po = 0; po < 6; po++) { var lines = [0, 1, 2].map(function (j) { var it = items[(po * 5 + j * 3) % items.length]; return { itemId: it.id, name: it.name, qty: U.rand(20, 100), received: 0, cost: it.cost }; }); var stt = ['draft', 'approved', 'partial', 'received', 'approved', 'draft'][po]; if (stt === 'received') lines.forEach(function (l) { l.received = l.qty; }); if (stt === 'partial') lines[0].received = lines[0].qty; db.insert('purchaseOrders', { number: 'PO-' + (501 + po), supplierId: sups[po % 5].id, date: U.addDays(T, -po * 4), status: stt, lines: lines, notes: '' }); }
      // Attendance last 10 days
      db.all('employees').forEach(function (em, i) { for (var dd2 = 1; dd2 <= 10; dd2++) { var day = U.addDays(T, -dd2); if (new Date(day + 'T12:00:00').getDay() === 5) continue; if ((i + dd2) % 11 === 0) continue; var late = (i + dd2) % 5 === 0; db.insert('attendance', { employeeId: em.id, date: day, in: late ? '09:' + U.pad(U.rand(16, 50)) : '08:' + U.pad(U.rand(40, 59)), out: '17:' + U.pad(U.rand(0, 30)) }); } });
      db.insert('advances', { employeeId: 'emp2', amount: 1000, date: U.addDays(T, -12), months: 2, notes: 'سلفة' });
      // Queue for today's arrived/inside
      var tickets = 0; appts.filter(function (x) { return x.date === T && ['arrived', 'inside', 'done'].indexOf(x.status) >= 0; }).forEach(function (x) { tickets++; var arr = new Date(); arr.setMinutes(arr.getMinutes() - U.rand(5, 70)); db.insert('queue', { ticket: tickets, patientId: x.patientId, doctorId: x.doctorId, appointmentId: x.id, date: T, status: x.status === 'arrived' ? 'waiting' : x.status === 'inside' ? 'inside' : 'done', arrivedAt: arr.toISOString(), calledAt: x.status !== 'arrived' ? new Date().toISOString() : '', walkin: false }); });
      // Surveys
      var COM = ['خدمة ممتازة والطبيب متعاون جدًا', 'وقت الانتظار كان طويلًا', 'العيادة نظيفة ومنظمة', 'الاستقبال ودود', 'الأسعار مرتفعة قليلًا', 'تجربة رائعة وسأعود مرة أخرى', '', 'الحجز عبر الواتساب سهل'];
      for (var sv = 0; sv < 34; sv++) db.insert('surveys', { patientId: pts[(sv * 3) % 60].id, doctorId: doctors[sv % 6].id, date: U.addDays(T, -U.rand(0, 45)), nps: [10, 9, 9, 8, 10, 7, 6, 9, 10, 4, 8, 9][sv % 12], wait: U.rand(2, 5), staff: U.rand(3, 5), doctor: U.rand(3, 5), comment: COM[sv % COM.length] });
      // Treatment plans
      db.insert('plans', { patientId: 'pat3', doctorId: 'doc3', title: 'خطة علاج أسنان شاملة', sessions: [{ name: 'تنظيف جير', done: true, date: U.addDays(T, -20) }, { name: 'حشو عصب ضرس 36', done: true, date: U.addDays(T, -10) }, { name: 'تركيب تاج', done: false, date: '' }, { name: 'متابعة', done: false, date: '' }], teeth: { 36: 'root', 46: 'caries', 18: 'missing' }, createdAt: new Date().toISOString() });
      db.insert('plans', { patientId: 'pat9', doctorId: 'doc5', title: 'تأهيل الركبة - 8 جلسات', sessions: [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return { name: 'جلسة علاج طبيعي ' + n, done: n <= 3, date: n <= 3 ? U.addDays(T, -n * 3) : '' }; }), teeth: {}, createdAt: new Date().toISOString() });
      // Rx templates
      db.insert('rxTemplates', { name: 'نزلة برد', items: [{ drugId: 'd1', name: 'باراسيتامول 500mg', dose: 'قرص', freq: 'كل 8 ساعات', duration: '5 أيام', notes: '' }, { drugId: 'd17', name: 'لوراتادين 10mg', dose: 'قرص', freq: 'مرة يوميًا', duration: '5 أيام', notes: '' }] });
      db.insert('rxTemplates', { name: 'التهاب لوزتين', items: [{ drugId: 'd4', name: 'أوجمنتين 1g', dose: 'قرص', freq: 'كل 12 ساعة', duration: '7 أيام', notes: 'بعد الأكل' }, { drugId: 'd2', name: 'إيبوبروفين 400mg', dose: 'قرص', freq: 'كل 8 ساعات', duration: '3 أيام', notes: 'بعد الأكل' }] });
      db.insert('rxTemplates', { name: 'ارتجاع المريء', items: [{ drugId: 'd14', name: 'أوميبرازول 20mg', dose: 'كبسولة', freq: 'قبل الإفطار', duration: '14 يوم', notes: '' }] });
      // Shift
      db.insert('shifts', { openedAt: new Date(Date.now() - 6 * 3600e3).toISOString(), openedBy: 'نورا السيد', opening: 1000, status: 'open', closedAt: '', counted: null, expected: null, diff: null });
    });
    App.db.setObj('seeded', true);
    App.db.log('seed', 'system', 'demo data');
  };
  App.ensureSeed = function () { if (!App.db.getObj('seeded', false) || !App.db.all('users').length) App.seed(); };
})(window.App);
